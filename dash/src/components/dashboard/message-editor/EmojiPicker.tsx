import { Button, Spinner } from "@heroui/react";
import { type KeyboardEvent, memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Emoji } from "@/lib/guild.ts";
import { emojiImage } from "@/utils/discord-cdn.ts";
import type { MessageToken } from "@/utils/message-tokens.ts";
import { loadEmojiData, type StandardEmoji, useEmojiData } from "./emoji-data.ts";
import { PickerSearch } from "./PickerSearch.tsx";
import { rank, STANDARD_EMOJI_KEYS } from "./suggestions.tsx";

const COLUMNS = 8;
// In pixels. A cell is as tall as a touch target, and as wide where the scrollbar takes no room.
const CELL_HEIGHT = 40;
const HEADING_HEIGHT = 28;

const FIRST: Position = { index: 0, section: 0 };

// Only the sections near the visible ones are laid out and painted, and only the one the active emoji is in, or was
// in, is rendered again when that changes
function EmojiSection({ activeIndex, id, onActiveChange, onPick, section, sectionIndex }: EmojiSectionProps) {
	const rows = Math.ceil(section.cells.length / COLUMNS);

	return (
		<div
			aria-labelledby={`${id}-heading`}
			className="[content-visibility:auto]"
			// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an `<optgroup>` cannot hold a grid of images
			role="group"
			style={{ containIntrinsicBlockSize: `auto ${HEADING_HEIGHT + rows * CELL_HEIGHT}px` }}
		>
			<div
				className="sticky top-0 z-1 flex h-7 items-center bg-overlay px-1 text-xs font-medium text-muted"
				id={`${id}-heading`}
			>
				{section.name}
			</div>

			<div className="grid grid-cols-8">
				{section.cells.map((cell, index) => (
					// oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the keys are those of the search field, which points here
					<div
						aria-label={cell.name}
						aria-selected={index === activeIndex}
						className="flex h-10 cursor-pointer scroll-mt-7 items-center justify-center rounded-lg text-2xl leading-none data-[active=true]:bg-default"
						data-active={index === activeIndex}
						id={`${id}-${index}`}
						key={cell.key}
						onClick={(event) => onPick(cell.insert, event.shiftKey)}
						onPointerMove={() => {
							if (index !== activeIndex) onActiveChange({ index, section: sectionIndex });
						}}
						// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an `<option>` cannot hold an image
						role="option"
						tabIndex={-1}
					>
						<EmojiGlyph cell={cell} />
					</div>
				))}
			</div>
		</div>
	);
}

const MemoizedEmojiSection = memo(EmojiSection);

// The emojis of the server, then the standard ones by category, as in Discord's picker: or, while searching, the ones
// of both whose name matches, the closest first
export function EmojiPicker({ emojis, onPick, shouldFocus }: EmojiPickerProps) {
	const data = useEmojiData();
	const [query, setQuery] = useState("");
	const [active, setActive] = useState(FIRST);
	// Left and right move the caret in what was typed in the search field, until up or down has gone into the grid
	const [isInGrid, setIsInGrid] = useState(false);
	const movedByKey = useRef(false);
	const listRef = useRef<HTMLDivElement>(null);
	const listId = useId();

	useEffect(loadEmojiData, []);

	// As a name is written in a message: `:thumbs up:` finds `thumbs_up`
	const search = query.trim().toLowerCase().replaceAll(":", "").replaceAll(/\s+/g, "_");

	const sections = useMemo<Section[]>(() => {
		if (search) {
			const cells = [
				...rank(emojis, search, ["name"]).map(serverCell),
				...rank(data.emojis, search, STANDARD_EMOJI_KEYS).map(standardCell),
			];

			return cells.length > 0 ? [{ cells, name: "Results" }] : [];
		}

		return [
			{ cells: emojis.map(serverCell), name: "This server" },
			...data.categories.map((category) => ({ cells: category.emojis.map(standardCell), name: category.name })),
		].filter((section) => section.cells.length > 0);
	}, [search, emojis, data]);

	const position = sections[active.section]?.cells[active.index] ? active : FIRST;
	const cell = sections[position.section]?.cells[position.index];
	const activeId = cell ? `${listId}-${position.section}-${position.index}` : undefined;

	useLayoutEffect(() => {
		if (!movedByKey.current || !activeId) return;

		movedByKey.current = false;
		listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	}, [activeId]);

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") {
			// The pick moves the focus to the editor, where the key would go on to break the line
			event.preventDefault();
			if (cell) onPick(cell.insert, event.shiftKey);
			return;
		}

		const isVertical = event.key === "ArrowDown" || event.key === "ArrowUp";
		const isHorizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
		if (!isVertical && !(isHorizontal && (isInGrid || query === ""))) return;

		event.preventDefault();
		movedByKey.current = true;
		setIsInGrid(true);
		setActive(move(sections, position, event.key));
	}

	return (
		<div className="flex w-80 max-w-full flex-col gap-2">
			<PickerSearch
				activeId={activeId}
				label="Search emojis"
				listId={listId}
				onKeyDown={handleKeyDown}
				onQueryChange={(next) => {
					setQuery(next);
					setActive(FIRST);
					setIsInGrid(false);
				}}
				query={query}
				shouldFocus={shouldFocus}
			/>

			{/* A press keeps the focus in the search field, which is where the keys are */}
			<div
				className="h-72 overflow-y-auto overscroll-contain"
				onMouseDown={(event) => event.preventDefault()}
				role="presentation"
			>
				{/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<select>` cannot be a grid of images */}
				<div aria-label="Emojis" id={listId} ref={listRef} role="listbox">
					{sections.map((section, index) => (
						<MemoizedEmojiSection
							activeIndex={index === position.section ? position.index : -1}
							id={`${listId}-${index}`}
							key={section.name}
							onActiveChange={setActive}
							onPick={onPick}
							section={section}
							sectionIndex={index}
						/>
					))}
				</div>

				{data.status === "loading" ? (
					<output className="flex items-center justify-center gap-2 py-6 text-sm text-muted">
						<Spinner color="current" size="sm" />
						Loading the standard emojis…
					</output>
				) : data.status === "failed" ? (
					<div className="flex flex-col items-center gap-2 py-6 text-sm" role="alert">
						The standard emojis could not be loaded.
						<Button onPress={loadEmojiData} size="sm" variant="secondary">
							Try again
						</Button>
					</div>
				) : sections.length === 0 ? (
					<p className="py-6 text-center text-sm text-muted">No emojis found</p>
				) : null}
			</div>

			{/* The name of the emoji the keys or the pointer are on, which a screen reader has from the list */}
			<div aria-hidden className="flex h-8 items-center gap-2 px-1 text-sm">
				{cell ? (
					<>
						<span className="flex size-7 shrink-0 items-center justify-center text-xl leading-none">
							<EmojiGlyph cell={cell} />
						</span>
						<span className="truncate">:{cell.name}:</span>
					</>
				) : null}
			</div>
		</div>
	);
}

function EmojiGlyph({ cell }: { readonly cell: Cell }) {
	return typeof cell.insert === "string" ? (
		cell.insert
	) : (
		<img alt="" className="size-[1.2em] object-contain" decoding="async" loading="lazy" src={cell.image} />
	);
}

function serverCell(emoji: Emoji): Cell {
	return {
		image: emojiImage(emoji.id, emoji.animated),
		insert: { animated: emoji.animated, id: emoji.id, name: emoji.name, type: "emoji" },
		key: emoji.id,
		name: emoji.name,
	};
}

function standardCell(emoji: StandardEmoji): Cell {
	return { insert: emoji.emoji, key: emoji.emoji, name: emoji.names[0] ?? emoji.emoji };
}

// Where an arrow key leads from an emoji. Each section starts its own rows, so up and down keep the column across
// two sections, or go to the end of a last row that is shorter.
function move(sections: readonly Section[], { index, section }: Position, key: string): Position {
	const count = sections[section]?.cells.length ?? 0;
	const previous = sections[section - 1]?.cells.length;
	const next = sections[section + 1]?.cells.length;
	const column = index % COLUMNS;

	switch (key) {
		case "ArrowRight":
			if (index + 1 < count) return { index: index + 1, section };
			return next === undefined ? { index, section } : { index: 0, section: section + 1 };

		case "ArrowLeft":
			if (index > 0) return { index: index - 1, section };
			return previous === undefined ? { index, section } : { index: previous - 1, section: section - 1 };

		case "ArrowDown":
			if (index + COLUMNS < count) return { index: index + COLUMNS, section };
			if (index - column + COLUMNS < count) return { index: count - 1, section };
			return next === undefined ? { index, section } : { index: Math.min(column, next - 1), section: section + 1 };

		default: {
			if (index >= COLUMNS) return { index: index - COLUMNS, section };
			if (previous === undefined) return { index, section };

			const lastRow = previous - 1 - ((previous - 1) % COLUMNS);
			return { index: Math.min(lastRow + column, previous - 1), section: section - 1 };
		}
	}
}

interface Cell {
	readonly image?: string;
	readonly insert: MessageToken | string;
	readonly key: string;
	readonly name: string;
}

interface Section {
	readonly cells: readonly Cell[];
	readonly name: string;
}

interface Position {
	readonly index: number;
	readonly section: number;
}

interface EmojiPickerProps {
	readonly emojis: readonly Emoji[];
	readonly onPick: (content: MessageToken | string, withShift: boolean) => void;
	readonly shouldFocus: boolean;
}

interface EmojiSectionProps {
	readonly activeIndex: number;
	readonly id: string;
	readonly onActiveChange: (position: Position) => void;
	readonly onPick: (content: MessageToken | string, withShift: boolean) => void;
	readonly section: Section;
	readonly sectionIndex: number;
}
