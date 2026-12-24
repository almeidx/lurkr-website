import { listboxItemVariants, listboxVariants } from "@heroui/styles";
import { type KeyOption, matchSorter, rankings } from "match-sorter";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import {
	inSkinTone,
	SKIN_TONES,
	type SkinTone,
	type StandardEmoji,
} from "@/modules/dashboard/messages/editor/emoji-data.ts";
import { hasPointerMoved } from "@/modules/dashboard/messages/editor/pointer-move.ts";
import { EmojiImage, UnicodeEmoji } from "@/modules/dashboard/messages/emoji-image.tsx";
import type { MessagePlaceholder, MessageToken } from "@/modules/dashboard/messages/message-tokens.ts";
import { decimalRoleColorToHex } from "@/utils/decimal-to-hex-color.ts";
import type { Emoji, Role } from "@/utils/discord.ts";

// The name without its braces, so that `le` is `{level}` before it is the `Level 1` of an example
const PLACEHOLDER_KEYS: readonly KeyOption<MessagePlaceholder>[] = [
	(placeholder) => placeholder.name.slice(1, -1),
	{ key: "description", threshold: rankings.CONTAINS },
	{ key: "example", threshold: rankings.CONTAINS },
];

// There are too many of them for a loose match, in which `lemon` is also the letters of `small_blue_diamond`
const STANDARD_EMOJI_KEYS: readonly KeyOption<StandardEmoji>[] = [{ key: "names", threshold: rankings.CONTAINS }];

const TONED_QUERY = /^(.+)_tone([1-5])$/;

const itemClassName = listboxItemVariants().item({
	className: "data-[active=true]:bg-default pointer-coarse:min-h-10",
});

// The server's own first, as in Discord: `wave_tone3` finds the emojis that have skin tones, in that one
export function findEmojis(
	emojis: readonly Emoji[],
	standardEmojis: readonly StandardEmoji[],
	query: string,
	skinTone: SkinTone,
	limit?: number,
): Suggestion[] {
	const toned = TONED_QUERY.exec(query);
	const tone = toned ? (SKIN_TONES[Number(toned[2])] ?? skinTone) : skinTone;

	return [
		...rank(emojis, query, ["name"], limit).map(serverEmoji),
		...rank(
			toned ? standardEmojis.filter((emoji) => emoji.toned !== undefined) : standardEmojis,
			toned?.[1] ?? query,
			STANDARD_EMOJI_KEYS,
			limit,
		).map((emoji) => standardEmoji(emoji, tone)),
	].slice(0, limit);
}

export function serverEmoji(emoji: Emoji): Suggestion {
	return {
		insert: { animated: emoji.animated, id: emoji.id, name: emoji.name, type: "emoji" },
		key: emoji.id,
		label: emoji.name,
	};
}

export function standardEmoji(emoji: StandardEmoji, skinTone: SkinTone): Suggestion {
	const { character, name } = inSkinTone(emoji, skinTone);
	return { insert: character, key: character, label: name };
}

export function suggestEmojis(...search: Parameters<typeof findEmojis>): Suggestion[] {
	return findEmojis(...search).map((suggestion) => ({
		...suggestion,
		icon:
			typeof suggestion.insert === "string" ? (
				<UnicodeEmoji
					aria-hidden
					className="size-4 shrink-0"
					decoding="async"
					emoji={suggestion.insert}
					height={16}
					width={16}
				/>
			) : (
				<EmojiImage
					alt=""
					animated={suggestion.insert.type === "emoji" && suggestion.insert.animated}
					className="size-4 shrink-0"
					decoding="async"
					fallback={<span className="size-4 shrink-0" />}
					height={16}
					id={suggestion.key}
					loading="lazy"
					width={16}
				/>
			),
	}));
}

export function suggestRoles(roles: readonly Role[], query: string, limit?: number): Suggestion[] {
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
}

export function suggestPlaceholders(
	placeholders: readonly MessagePlaceholder[],
	query: string,
	limit?: number,
): Suggestion[] {
	return rank(placeholders, query, PLACEHOLDER_KEYS, limit).map((placeholder) => ({
		description: `${placeholder.description} · ${placeholder.example}`,
		insert: { name: placeholder.name, type: "placeholder" },
		key: placeholder.name,
		label: placeholder.name,
	}));
}

// The closest matches first, in the order they were given when they match as well
function rank<Item extends object>(
	items: readonly Item[],
	query: string,
	keys: readonly KeyOption<Item>[],
	limit?: number,
): Item[] {
	return matchSorter(items, query, { baseSort: (a, b) => (a.index < b.index ? -1 : 1), keys }).slice(0, limit);
}

// The focus stays in the editor or the search field, which points here with `aria-activedescendant`
export function SuggestionList({ activeIndex, id, label, onActiveChange, onPick, suggestions }: SuggestionListProps) {
	const listRef = useRef<HTMLDivElement>(null);
	// The option that the pointer made active, until the effect has seen it. It is under the pointer: scrolling to it would
	// move the list away from there
	const pointedIndex = useRef<number>(null);
	const keys = suggestions.map((suggestion) => suggestion.key).join("\n");

	useLayoutEffect(() => {
		const isPointed = pointedIndex.current === activeIndex;
		pointedIndex.current = null;
		if (!isPointed) listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
		// oxlint-disable-next-line react/exhaustive-effect-dependencies -- other results under the same index scroll too
	}, [activeIndex, keys]);

	return (
		// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<select>` cannot be the popup of a text field
		<div aria-label={label} className={listboxVariants()} id={id} ref={listRef} role="listbox">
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
						if (index === activeIndex || !hasPointerMoved()) return;

						pointedIndex.current = index;
						onActiveChange(index);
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
	readonly insert: MessageToken | string;
	readonly key: string;
	readonly label: string;
}

interface SuggestionListProps {
	readonly activeIndex: number;
	readonly id: string;
	readonly label: string;
	readonly onActiveChange: (index: number) => void;
	readonly onPick: (suggestion: Suggestion, withShift: boolean) => void;
	readonly suggestions: readonly Suggestion[];
}
