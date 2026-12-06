import { listboxItemVariants, listboxVariants } from "@heroui/styles";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
	$createTextNode,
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
import { type KeyOption, matchSorter, rankings } from "match-sorter";
import { type ReactNode, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Emoji, Role } from "@/lib/guild.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import { emojiImage } from "@/utils/discord-cdn.ts";
import {
	type AutocompleteQuery,
	type AutocompleteTrigger,
	findAutocompleteQuery,
	type MessagePlaceholder,
	type MessageToken,
} from "@/utils/message-tokens.ts";
import { MessageTokenNode } from "./MessageTokenNode.tsx";
import { $locate, $offsetOf, $selectOffsets } from "./projection.ts";

const MAX_SUGGESTIONS = 10;
const VIEWPORT_MARGIN = 8;
const CARET_GAP = 4;

const LIST_LABELS = { ":": "Emojis", "@": "Roles", "{": "Placeholders" } as const;

// A name is matched loosely, as a role's or an emoji's is: the sentences only by the words that are in them
const PLACEHOLDER_KEYS: readonly KeyOption<MessagePlaceholder>[] = [
	"name",
	{ key: "description", threshold: rankings.CONTAINS },
	{ key: "example", threshold: rankings.CONTAINS },
];

const itemClassName = listboxItemVariants().item({ className: "data-[active=true]:bg-default" });

export function useMessageAutocomplete({ emojis, placeholders, roles }: MessageAutocompleteOptions) {
	const [editor] = useLexicalComposerContext();
	const [active, setActive] = useState<ActiveQuery | null>(null);
	const menuRef = useRef<HTMLDivElement>(null);
	const listId = useId();

	const trigger = active?.trigger;
	const query = active?.query;
	const suggestions = useMemo(
		() => (trigger === undefined || query === undefined ? [] : suggest(trigger, query, emojis, roles, placeholders)),
		[trigger, query, emojis, roles, placeholders],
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
			$insertToken(active, suggestion.token);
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
	}, [editor, active, activeIndex, isOpen, suggestions]);

	// After every render: the menu is as tall as its suggestions, which change without the query changing place
	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu || !active) return;

		placeMenu(menu, editor, active);
		menu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	});

	useEffect(() => {
		if (!active || !isOpen) return;

		const place = () => {
			if (menuRef.current) placeMenu(menuRef.current, editor, active);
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
						{/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<select>` cannot be the popup of a text editor */}
						<div aria-label={LIST_LABELS[active.trigger]} className={listboxVariants()} id={listId} role="listbox">
							{suggestions.map((suggestion, index) => (
								// oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the keys are the editor's, which keeps the focus and points here with `aria-activedescendant`
								<div
									aria-selected={index === activeIndex}
									className={itemClassName}
									data-active={index === activeIndex}
									id={`${listId}-${index}`}
									key={suggestion.key}
									onClick={() => editor.update(() => $insertToken(active, suggestion.token))}
									onPointerMove={() => {
										if (index !== activeIndex) setActive({ ...active, index });
									}}
									// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an `<option>` cannot hold an icon and a description
									role="option"
									tabIndex={-1}
								>
									{suggestion.icon}

									<span className="flex min-w-0 flex-col">
										<span className="wrap-break-word">{suggestion.label}</span>
										{suggestion.description ? (
											<span className="text-xs wrap-break-word text-muted">{suggestion.description}</span>
										) : null}
									</span>
								</div>
							))}
						</div>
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

function $insertToken({ query, start }: ActiveQuery, token: MessageToken) {
	$selectOffsets(start, start + 1 + query.length)?.insertNodes([new MessageTokenNode(token), $createTextNode(" ")]);
}

function suggest(
	trigger: AutocompleteTrigger,
	query: string,
	emojis: readonly Emoji[],
	roles: readonly Role[],
	placeholders: readonly MessagePlaceholder[],
): Suggestion[] {
	switch (trigger) {
		case ":":
			return rank(emojis, query, ["name"]).map((emoji) => ({
				icon: (
					<img
						alt=""
						className="size-4 shrink-0"
						decoding="async"
						height={16}
						loading="lazy"
						src={emojiImage(emoji.id, emoji.animated)}
						width={16}
					/>
				),
				key: emoji.id,
				label: emoji.name,
				token: { animated: emoji.animated, id: emoji.id, name: emoji.name, type: "emoji" },
			}));

		case "@":
			return rank(roles, query, ["name"]).map((role) => ({
				icon: (
					<span
						aria-hidden
						className="size-4 shrink-0 rounded-full"
						style={{ backgroundColor: decimalRoleColorToHex(role.color) }}
					/>
				),
				key: role.id,
				label: role.name,
				token: { id: role.id, type: "role" },
			}));

		case "{":
			return rank(placeholders, query, PLACEHOLDER_KEYS).map((placeholder) => ({
				description: `${placeholder.description} · ${placeholder.example}`,
				key: placeholder.name,
				label: placeholder.name,
				token: { name: placeholder.name, type: "placeholder" },
			}));
	}
}

function rank<Item extends object>(items: readonly Item[], query: string, keys: readonly KeyOption<Item>[]): Item[] {
	return matchSorter(items, query, { baseSort: (a, b) => (a.index < b.index ? -1 : 1), keys }).slice(
		0,
		MAX_SUGGESTIONS,
	);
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

	menu.style.maxHeight = "";
	const isAbove = menu.offsetHeight > below && above > below;
	const maxHeight = Math.max(isAbove ? above : below, 0);
	const x = Math.max(Math.min(anchor.left, left + width - menu.offsetWidth - VIEWPORT_MARGIN), left + VIEWPORT_MARGIN);
	const y = isAbove ? anchor.top - CARET_GAP - Math.min(menu.offsetHeight, maxHeight) : anchor.bottom + CARET_GAP;

	menu.style.maxHeight = `${maxHeight}px`;
	menu.style.translate = `${x}px ${y}px`;
}

interface MessageAutocompleteOptions {
	readonly emojis: readonly Emoji[];
	readonly placeholders: readonly MessagePlaceholder[];
	readonly roles: readonly Role[];
}

// `start` is the place of the trigger character in the whole text, not in the node it is in: a node is replaced
// when its style changes
interface ActiveQuery extends AutocompleteQuery {
	readonly index: number;
}

interface Suggestion {
	readonly description?: string;
	readonly icon?: ReactNode;
	readonly key: string;
	readonly label: string;
	readonly token: MessageToken;
}
