import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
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
import { type ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { MessageFormat } from "@/utils/message-format.ts";
import {
	type AutocompleteQuery,
	findAutocompleteQuery,
	type MessagePlaceholder,
	type MessageToken,
} from "@/utils/message-tokens.ts";
import { loadEmojiData, useEmojiData, useSkinTone } from "./emoji-data.ts";
import { $insertContent, $locate, $offsetOf, $selectOffsets } from "./projection.ts";
import { suggest, SuggestionList } from "./suggestions.tsx";

const MAX_SUGGESTIONS = 10;
const NONE: readonly never[] = [];
const VIEWPORT_MARGIN = 8;
const CARET_GAP = 4;

const LIST_LABELS = { ":": "Emojis", "@": "Roles", "{": "Placeholders" } as const;

export function useMessageAutocomplete({ emojis, format, placeholders, roles }: MessageAutocompleteOptions) {
	const [editor] = useLexicalComposerContext();
	const [active, setActive] = useState<ActiveQuery | null>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const listId = useId();

	const { emojis: standardEmojis } = useEmojiData();
	const skinTone = useSkinTone();
	const trigger = active?.trigger;
	const query = active?.query;
	const suggestions = useMemo(
		() =>
			trigger === undefined || query === undefined
				? []
				: suggest(
						trigger,
						query,
						// Only what Discord renders in this field: a trigger with nothing to offer opens no menu
						{
							emojis: format.emojis ? emojis : NONE,
							placeholders,
							roles: format.roles ? roles : NONE,
							skinTone,
							standardEmojis: format.emojis ? standardEmojis : NONE,
						},
						MAX_SUGGESTIONS,
					),
		[trigger, query, format, emojis, placeholders, roles, skinTone, standardEmojis],
	);
	const isOpen = suggestions.length > 0;
	const activeIndex = active ? Math.min(active.index, suggestions.length - 1) : 0;

	useEffect(
		() =>
			mergeRegister(
				editor.registerUpdateListener(({ editorState }) => {
					const next = editorState.read(() => $findQuery());

					setActive((previous) =>
						previous?.start === next?.start && previous?.trigger === next?.trigger && previous?.query === next?.query
							? previous
							: next,
					);
				}),
				editor.registerCommand(
					BLUR_COMMAND,
					() => {
						setActive(null);
						return false;
					},
					COMMAND_PRIORITY_NORMAL,
				),
			),
		[editor],
	);

	useEffect(() => {
		if (trigger === ":" && format.emojis) loadEmojiData();
	}, [trigger, format.emojis]);

	useEffect(() => {
		if (!active || !isOpen) return;

		const move = (step: number) => (event: KeyboardEvent) => {
			event.preventDefault();
			setActive({ ...active, index: (activeIndex + step + suggestions.length) % suggestions.length });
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
					setActive(null);
					return true;
				},
				COMMAND_PRIORITY_NORMAL,
			),
		);
	}, [editor, active, activeIndex, isOpen, suggestions, format.spaced]);

	// After every render: the menu is as tall as its suggestions, which change without the query changing place
	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu || !active) return;

		placeMenu(menu, editor, active);
		// After it is placed, which is what gives it the height it scrolls in
		menu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	});

	useEffect(() => {
		if (!active || !isOpen) return;

		const place = (event: Event) => {
			const menu = menuRef.current;
			// Its own scrolling moves nothing it is placed by, and placing it again would scroll it back to the top
			if (menu && !(event.target instanceof Node && menu.contains(event.target))) placeMenu(menu, editor, active);
		};

		// The page, the editor and, with an on-screen keyboard, the visual viewport can all move the caret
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
					// Focus stays in the editor, which is what the keys act on: a press on the menu must not take it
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
							onActiveChange={(index) => setActive({ ...active, index })}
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

function $findQuery(): ActiveQuery | null {
	const selection = $getSelection();
	if (!$isRangeSelection(selection) || !selection.isCollapsed() || selection.anchor.type !== "text") return null;

	const node = selection.anchor.getNode();
	if (!$isTextNode(node) || !node.isSimpleText()) return null;

	// The text before the caret can be in several nodes, one for each style
	let before = node.getTextContent().slice(0, selection.anchor.offset);

	for (
		let previous = node.getPreviousSibling();
		$isTextNode(previous) && previous.isSimpleText();
		previous = previous.getPreviousSibling()
	) {
		before = previous.getTextContent() + before;
	}

	const query = findAutocompleteQuery(before);
	return query && { ...query, index: 0, start: $offsetOf(selection.anchor) - before.length + query.start };
}

function $insertSuggestion({ query, start }: ActiveQuery, content: MessageToken | string, spaced: boolean) {
	const typed = $selectOffsets(start, start + 1 + query.length);
	if (typed) $insertContent(typed, content, spaced);
}

// Below the line of the trigger character, or above it when that is where the room is, inside the visible viewport
function placeMenu(menu: HTMLElement, editor: LexicalEditor, { start }: ActiveQuery) {
	// Where the text is right after the trigger character, which is then the one before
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

	// Measured without its limit, which scrolls it back to the top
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

// `start` is the place of the trigger character in the whole text, not in the node it is in: a node is replaced
// when its style changes
interface ActiveQuery extends AutocompleteQuery {
	readonly index: number;
}
