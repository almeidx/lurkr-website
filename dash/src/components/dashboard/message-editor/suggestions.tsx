import { listboxItemVariants, listboxVariants } from "@heroui/styles";
import { type KeyOption, matchSorter, rankings } from "match-sorter";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import type { Emoji, Role } from "@/lib/guild.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import { emojiImage } from "@/utils/discord-cdn.ts";
import type { AutocompleteTrigger, MessagePlaceholder, MessageToken } from "@/utils/message-tokens.ts";
import type { StandardEmoji } from "./emoji-data.ts";

// A name is matched loosely, as a role's or an emoji's is: the sentences only by the words that are in them
const PLACEHOLDER_KEYS: readonly KeyOption<MessagePlaceholder>[] = [
	"name",
	{ key: "description", threshold: rankings.CONTAINS },
	{ key: "example", threshold: rankings.CONTAINS },
];

// There are too many of them for a loose match, in which `lemon` is also the letters of `small_blue_diamond`
export const STANDARD_EMOJI_KEYS: readonly KeyOption<StandardEmoji>[] = [
	{ key: "names", threshold: rankings.CONTAINS },
];

const itemClassName = listboxItemVariants().item({
	className: "data-[active=true]:bg-default pointer-coarse:min-h-10",
});

// What the autocomplete of the editor and the pickers of its toolbar both offer for what was typed
export function suggest(
	trigger: AutocompleteTrigger,
	query: string,
	{ emojis, placeholders, roles, standardEmojis }: SuggestionSources,
	limit = Number.POSITIVE_INFINITY,
): Suggestion[] {
	switch (trigger) {
		case ":":
			return [
				...rank(emojis, query, ["name"], limit).map((emoji): Suggestion => ({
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
					insert: { animated: emoji.animated, id: emoji.id, name: emoji.name, type: "emoji" },
					key: emoji.id,
					label: emoji.name,
				})),
				// After the server's own, as in Discord
				...rank(standardEmojis, query, STANDARD_EMOJI_KEYS, limit).map((emoji): Suggestion => ({
					icon: (
						<span aria-hidden className="w-4 shrink-0 text-center leading-4">
							{emoji.emoji}
						</span>
					),
					insert: emoji.emoji,
					key: emoji.emoji,
					label: emoji.names[0] ?? emoji.emoji,
				})),
			].slice(0, limit);

		case "@":
			return rank(roles, query, ["name"], limit).map((role) => ({
				icon: (
					<span
						aria-hidden
						className="size-4 shrink-0 rounded-full"
						style={{ backgroundColor: decimalRoleColorToHex(role.color) }}
					/>
				),
				insert: { id: role.id, type: "role" },
				key: role.id,
				label: role.name,
			}));

		case "{":
			return rank(placeholders, query, PLACEHOLDER_KEYS, limit).map((placeholder) => ({
				description: `${placeholder.description} · ${placeholder.example}`,
				insert: { name: placeholder.name, type: "placeholder" },
				key: placeholder.name,
				label: placeholder.name,
			}));
	}
}

// The closest matches first, in the order they were given when they match as well
export function rank<Item extends object>(
	items: readonly Item[],
	query: string,
	keys: readonly KeyOption<Item>[],
	limit = Number.POSITIVE_INFINITY,
): Item[] {
	return matchSorter(items, query, { baseSort: (a, b) => (a.index < b.index ? -1 : 1), keys }).slice(0, limit);
}

// The focus stays where the keys are typed, the editor or a search field, which points here with
// `aria-activedescendant`
export function SuggestionList({
	activeIndex,
	className,
	id,
	label,
	onActiveChange,
	onPick,
	suggestions,
}: SuggestionListProps) {
	const listRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
	}, [activeIndex]);

	return (
		// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<select>` cannot be the popup of a text field
		<div aria-label={label} className={listboxVariants({ className })} id={id} ref={listRef} role="listbox">
			{suggestions.map((suggestion, index) => (
				// oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the keys are those of the field that points here
				<div
					aria-selected={index === activeIndex}
					className={itemClassName}
					data-active={index === activeIndex}
					id={`${id}-${index}`}
					key={suggestion.key}
					onClick={(event) => onPick(suggestion, event.shiftKey)}
					onPointerMove={() => {
						if (index !== activeIndex) onActiveChange(index);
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
	);
}

export interface Suggestion {
	readonly description?: string;
	readonly icon?: ReactNode;
	// A token, or the text of a standard emoji
	readonly insert: MessageToken | string;
	readonly key: string;
	readonly label: string;
}

export interface SuggestionSources {
	readonly emojis: readonly Emoji[];
	readonly placeholders: readonly MessagePlaceholder[];
	readonly roles: readonly Role[];
	readonly standardEmojis: readonly StandardEmoji[];
}

interface SuggestionListProps {
	readonly activeIndex: number;
	readonly className?: string;
	readonly id: string;
	readonly label: string;
	readonly onActiveChange: (index: number) => void;
	readonly onPick: (suggestion: Suggestion, withShift: boolean) => void;
	readonly suggestions: readonly Suggestion[];
}
