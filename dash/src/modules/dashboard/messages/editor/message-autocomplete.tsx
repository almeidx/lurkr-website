import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useSelector } from "@tanstack/react-store";
import {
	$getRoot,
	$getSelection,
	$isElementNode,
	$isRangeSelection,
	$isTextNode,
	BLUR_COMMAND,
	COMMAND_PRIORITY_NORMAL,
	KEY_ARROW_DOWN_COMMAND,
	KEY_ARROW_UP_COMMAND,
	KEY_ENTER_COMMAND,
	KEY_ESCAPE_COMMAND,
	KEY_TAB_COMMAND,
	type LexicalEditor,
	mergeRegister,
} from "lexical";
import { type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
	type AutocompleteEvent,
	autocompleteReducer,
	initialAutocompleteState,
} from "@/modules/dashboard/messages/editor/autocomplete-state.ts";
import { emojiStore, loadEmojiData, type StandardEmoji } from "@/modules/dashboard/messages/editor/emoji-data.ts";
import {
	$insertContent,
	$locate,
	$messageText,
	$offsetOf,
	$selectOffsets,
} from "@/modules/dashboard/messages/editor/projection.ts";
import {
	suggestEmojis,
	type Suggestion,
	SuggestionList,
	suggestPlaceholders,
	suggestRoles,
} from "@/modules/dashboard/messages/editor/suggestions.tsx";
import type { MessageFormat } from "@/modules/dashboard/messages/message-format.ts";
import {
	type AutocompleteQuery,
	findAutocompleteQuery,
	type MessagePlaceholder,
	type MessageToken,
} from "@/modules/dashboard/messages/message-tokens.ts";
import type { Emoji, Role } from "@/utils/discord.ts";

const MAX_SUGGESTIONS = 10;
const NONE: readonly Suggestion[] = [];
const NO_EMOJIS: readonly StandardEmoji[] = [];
const VIEWPORT_MARGIN = 8;
const CARET_GAP = 4;

const LIST_LABELS = { ":": "Emojis", "@": "Roles", "{": "Placeholders" } as const;

export function useMessageAutocomplete({ emojis, format, placeholders, roles }: MessageAutocompleteOptions) {
	const [editor] = useLexicalComposerContext();
	const [state, setState] = useState(initialAutocompleteState);
	// Not `useReducer`, which renders for every event, also when the state stays the same
	const dispatch = useCallback(
		(event: AutocompleteEvent) => setState((previous) => autocompleteReducer(previous, event)),
		[],
	);
	const active = state.status === "open" ? state.query : null;
	const menuRef = useRef<HTMLDivElement>(null);
	const listId = useId();

	const trigger = active?.trigger;
	const query = active?.query;
	const hasEmojiQuery = trigger === ":" && format.emojis;
	// The same for every editor without such a query, which is then not rendered when they load or change
	const standardEmojis = useSelector(emojiStore, (state) => (hasEmojiQuery ? state.emojis : NO_EMOJIS));
	const skinTone = useSelector(emojiStore, (state) => (hasEmojiQuery ? state.skinTone : 0));
	const suggestions = useMemo(() => {
		if (query === undefined) return NONE;
		if (trigger === "{") return suggestPlaceholders(placeholders, query, MAX_SUGGESTIONS);
		if (trigger === "@") return format.roles ? suggestRoles(roles, query, MAX_SUGGESTIONS) : NONE;
		return format.emojis ? suggestEmojis(emojis, standardEmojis, query, skinTone, MAX_SUGGESTIONS) : NONE;
	}, [trigger, query, format, emojis, placeholders, roles, skinTone, standardEmojis]);
	const isOpen = suggestions.length > 0;
	const activeIndex = state.status === "open" ? Math.min(state.index, suggestions.length - 1) : 0;
	const isPointed = state.status === "open" && state.isPointed;

	useEffect(
		() =>
			mergeRegister(
				editor.registerUpdateListener(({ editorState }) => {
					dispatch(editorState.read(() => ({ message: $messageText(), query: $findQuery(), type: "updated" })));
				}),
				editor.registerCommand(
					BLUR_COMMAND,
					() => {
						dispatch({ type: "blurred" });
						return false;
					},
					COMMAND_PRIORITY_NORMAL,
				),
			),
		[editor, dispatch],
	);

	useEffect(() => {
		if (hasEmojiQuery) loadEmojiData();
	}, [hasEmojiQuery]);

	useEffect(() => {
		if (!active || !isOpen) return;

		const move = (step: number) => (event: KeyboardEvent) => {
			event.preventDefault();
			dispatch({ count: suggestions.length, step, type: "moved" });
			return true;
		};

		const accept = (event: KeyboardEvent | null) => {
			const suggestion = suggestions[activeIndex];
			// Shift+Tab goes back to the field before, as it does without the menu
			if (!suggestion || (event?.key === "Tab" && event.shiftKey)) return false;

			event?.preventDefault();
			$insertSuggestion(active, suggestion.insert, format.spaced);
			return true;
		};

		return mergeRegister(
			editor.registerCommand(KEY_ARROW_DOWN_COMMAND, move(1), COMMAND_PRIORITY_NORMAL),
			editor.registerCommand(KEY_ARROW_UP_COMMAND, move(-1), COMMAND_PRIORITY_NORMAL),
			editor.registerCommand(KEY_ENTER_COMMAND, accept, COMMAND_PRIORITY_NORMAL),
			editor.registerCommand(KEY_TAB_COMMAND, accept, COMMAND_PRIORITY_NORMAL),
			editor.registerCommand(
				KEY_ESCAPE_COMMAND,
				(event) => {
					event.preventDefault();
					dispatch({ message: $messageText(), type: "dismissed" });
					return true;
				},
				COMMAND_PRIORITY_NORMAL,
			),
		);
	}, [editor, dispatch, active, activeIndex, isOpen, suggestions, format.spaced]);

	// After every render: the suggestions, and with them the height of the menu, change without the query moving
	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu || !active) return;

		placeMenu(menu, editor, active);
		// Scrolling to an option that the edge cuts would move it from under the pointer
		if (!isPointed) menu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	});

	useEffect(() => {
		if (!active || !isOpen) return;

		const place = (event: Event) => {
			const menu = menuRef.current;
			// Placing the menu again for its own scrolling would scroll it back to the top
			if (menu && !(event.target instanceof Node && menu.contains(event.target))) placeMenu(menu, editor, active);
		};

		window.addEventListener("scroll", place, true);
		window.addEventListener("resize", place);
		window.visualViewport?.addEventListener("resize", place);
		window.visualViewport?.addEventListener("scroll", place);

		return () => {
			window.removeEventListener("scroll", place, true);
			window.removeEventListener("resize", place);
			window.visualViewport?.removeEventListener("resize", place);
			window.visualViewport?.removeEventListener("scroll", place);
		};
	}, [editor, active, isOpen]);

	const menu: ReactNode =
		active && isOpen
			? createPortal(
					<div
						className="fixed top-0 left-0 z-10000 w-max max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl bg-overlay text-sm text-overlay-foreground shadow-overlay"
						onMouseDown={(event) => event.preventDefault()}
						ref={menuRef}
						role="presentation"
					>
						<SuggestionList
							activeIndex={activeIndex}
							id={listId}
							label={LIST_LABELS[active.trigger]}
							onActiveChange={(index) => dispatch({ index, type: "hovered" })}
							onPick={(suggestion) => editor.update(() => $insertSuggestion(active, suggestion.insert, format.spaced))}
							suggestions={suggestions}
						/>
					</div>,
					document.body,
				)
			: null;

	return {
		activeId: isOpen ? `${listId}-${activeIndex}` : undefined,
		listId: isOpen ? listId : undefined,
		menu,
	};
}

function $findQuery(): AutocompleteQuery | null {
	const selection = $getSelection();
	if (!$isRangeSelection(selection) || !selection.isCollapsed() || selection.anchor.type !== "text") return null;

	const node = selection.anchor.getNode();
	if (!$isTextNode(node) || !node.isSimpleText()) return null;

	let before = node.getTextContent().slice(0, selection.anchor.offset);

	for (
		let previous = node.getPreviousSibling();
		$isTextNode(previous) && previous.isSimpleText();
		previous = previous.getPreviousSibling()
	) {
		before = previous.getTextContent() + before;
	}

	const query = findAutocompleteQuery(before);
	return query && { ...query, start: $offsetOf(selection.anchor) - before.length + query.start };
}

function $insertSuggestion({ query, start }: AutocompleteQuery, content: MessageToken | string, spaced: boolean) {
	const typed = $selectOffsets(start, start + 1 + query.length);
	if (typed) $insertContent(typed, content, spaced);
}

function placeMenu(menu: HTMLElement, editor: LexicalEditor, { start }: AutocompleteQuery) {
	const [key, offset] = editor.getEditorState().read(() => {
		const paragraph = $getRoot().getFirstChild();
		return $isElementNode(paragraph) ? $locate(paragraph, start + 1) : [];
	});
	const element = key === undefined ? null : editor.getElementByKey(key);
	const text = element?.firstChild;
	if (!element) return;

	let anchor = element.getBoundingClientRect();

	if (text instanceof Text && offset !== undefined && offset > 0 && offset <= text.length) {
		const range = document.createRange();
		range.setStart(text, offset - 1);
		range.setEnd(text, offset);
		anchor = range.getBoundingClientRect();
	}

	const viewport = window.visualViewport;
	const top = viewport?.offsetTop ?? 0;
	const left = viewport?.offsetLeft ?? 0;
	const width = viewport?.width ?? window.innerWidth;
	const height = viewport?.height ?? window.innerHeight;

	const above = anchor.top - top - CARET_GAP - VIEWPORT_MARGIN;
	const below = top + height - anchor.bottom - CARET_GAP - VIEWPORT_MARGIN;

	// Measuring it without its limit scrolls it back to the top
	const { scrollTop } = menu;
	menu.style.maxHeight = "";
	const isAbove = menu.offsetHeight > below && above > below;
	const maxHeight = Math.max(isAbove ? above : below, 0);
	const x = Math.max(Math.min(anchor.left, left + width - menu.offsetWidth - VIEWPORT_MARGIN), left + VIEWPORT_MARGIN);
	const y = isAbove ? anchor.top - CARET_GAP - Math.min(menu.offsetHeight, maxHeight) : anchor.bottom + CARET_GAP;

	menu.style.maxHeight = `${maxHeight}px`;
	menu.scrollTop = scrollTop;
	menu.style.translate = `${x}px ${y}px`;
}

interface MessageAutocompleteOptions {
	readonly emojis: readonly Emoji[];
	readonly format: MessageFormat;
	readonly placeholders: readonly MessagePlaceholder[];
	readonly roles: readonly Role[];
}
