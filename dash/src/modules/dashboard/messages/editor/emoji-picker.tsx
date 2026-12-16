import { Button, Spinner, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { type KeyboardEvent, memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Emoji } from "@/modules/dashboard/api-types.ts";
import {
	loadEmojiData,
	setSkinTone,
	SKIN_TONES,
	type SkinTone,
	useEmojiData,
	useSkinTone,
} from "@/modules/dashboard/messages/editor/emoji-data.ts";
import { EmojiImage, UnicodeEmoji } from "@/modules/dashboard/messages/editor/emoji-image.tsx";
import { PickerSearch } from "@/modules/dashboard/messages/editor/picker-search.tsx";
import {
	findEmojis,
	serverEmoji,
	standardEmoji,
	type Suggestion,
} from "@/modules/dashboard/messages/editor/suggestions.tsx";
import type { MessageToken } from "@/modules/dashboard/messages/message-tokens.ts";

const COLUMNS = 8;
const CELL_HEIGHT = 40;
const HEADING_HEIGHT = 28;
const LIST_HEIGHT = 288;
const DRAWN_ROWS_AROUND = 4;
// A scroll of this many rows or more between two frames is passing by: what it passes is not drawn
const PASSING_ROWS = 3;
const SETTLE_DELAY = 120;

const FIRST: Position = { index: 0, section: 0 };

const SKIN_TONE_SAMPLES = ["👏", "👏🏻", "👏🏼", "👏🏽", "👏🏾", "👏🏿"];
const SKIN_TONE_LABELS = ["No", "Light", "Medium-light", "Medium", "Medium-dark", "Dark"];

// A row has its images once it is in view or about to be, and keeps them: each is a file to fetch and parse
function EmojiSection({
	activeIndex,
	drawnFrom,
	drawnTo,
	id,
	onActiveChange,
	onPick,
	section,
	sectionIndex,
}: EmojiSectionProps) {
	const rows = Math.ceil(section.cells.length / COLUMNS);
	const [drawn, setDrawn] = useState<DrawnRows>({ rows: new Set(), section });
	const drawnRows = drawn.section === section ? drawn.rows : new Set<number>();

	// While rendering: an effect would draw them a frame late
	if (drawn.section !== section || !isDrawn(drawnRows, drawnFrom, drawnTo)) {
		const next = new Set(drawnRows);
		for (let row = drawnFrom; row < drawnTo; row++) next.add(row);
		setDrawn({ rows: next, section });
	}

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
						aria-label={cell.label}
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
						{drawnRows.has(Math.floor(index / COLUMNS)) ? <EmojiGlyph cell={cell} /> : null}
					</div>
				))}
			</div>
		</div>
	);
}

const MemoizedEmojiSection = memo(EmojiSection);

function isDrawn(rows: ReadonlySet<number>, from: number, to: number) {
	for (let row = from; row < to; row++) {
		if (!rows.has(row)) return false;
	}

	return true;
}

export function EmojiPicker({ emojis, onPick, shouldFocus }: EmojiPickerProps) {
	const data = useEmojiData();
	const skinTone = useSkinTone();
	const [query, setQuery] = useState("");
	const [active, setActive] = useState(FIRST);
	// Left and right move the caret in what was typed in the search field, until up or down has gone into the grid
	const [isInGrid, setIsInGrid] = useState(false);
	const [scrolledRows, setScrolledRows] = useState(0);
	const lastScroll = useRef({ rows: 0, timer: 0 });
	const movedByKey = useRef(false);
	const listRef = useRef<HTMLDivElement>(null);
	const scrollerRef = useRef<HTMLDivElement>(null);
	const listId = useId();

	useEffect(() => () => clearTimeout(lastScroll.current.timer), []);

	function handleScroll(scrollTop: number) {
		const rows = Math.floor(scrollTop / CELL_HEIGHT);
		const isPassing = Math.abs(rows - lastScroll.current.rows) >= PASSING_ROWS;

		clearTimeout(lastScroll.current.timer);
		lastScroll.current.rows = rows;

		if (isPassing) lastScroll.current.timer = window.setTimeout(() => setScrolledRows(rows), SETTLE_DELAY);
		else setScrolledRows(rows);
	}

	const search = query.trim().toLowerCase().replaceAll(":", "").replaceAll(/\s+/g, "_");

	// A section is rendered again, and its drawn rows start over, when it is another object
	const sections = useMemo<Section[]>(
		() =>
			(search
				? [{ cells: findEmojis(emojis, data.emojis, search, skinTone), name: "Results" }]
				: [
						{ cells: emojis.map(serverEmoji), name: "This server" },
						...data.categories.map((category) => ({
							cells: category.emojis.map((emoji) => standardEmoji(emoji, skinTone)),
							name: category.name,
						})),
					]
			).filter((section) => section.cells.length > 0),
		[search, emojis, data, skinTone],
	);

	let top = 0;
	const sectionTops = sections.map((section) => {
		const rowsTop = top + HEADING_HEIGHT;
		top = rowsTop + Math.ceil(section.cells.length / COLUMNS) * CELL_HEIGHT;
		return rowsTop;
	});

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

					clearTimeout(lastScroll.current.timer);
					lastScroll.current.rows = 0;
					setScrolledRows(0);
					if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
				}}
				query={query}
				shouldFocus={shouldFocus}
			/>

			<div
				className="h-72 overflow-y-auto overscroll-contain"
				onMouseDown={(event) => event.preventDefault()}
				onScroll={(event) => handleScroll(event.currentTarget.scrollTop)}
				ref={scrollerRef}
				role="presentation"
			>
				{/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<select>` cannot be a grid of images */}
				<div aria-label="Emojis" id={listId} ref={listRef} role="listbox">
					{sections.map((section, index) => {
						const rows = Math.ceil(section.cells.length / COLUMNS);
						const first =
							Math.floor((scrolledRows * CELL_HEIGHT - (sectionTops[index] ?? 0)) / CELL_HEIGHT) - DRAWN_ROWS_AROUND;
						const last = first + Math.ceil(LIST_HEIGHT / CELL_HEIGHT) + 1 + 2 * DRAWN_ROWS_AROUND;
						// The same two numbers for every section that is not in view, which is then not rendered again
						const isInView = last > 0 && first < rows;

						return (
							<MemoizedEmojiSection
								activeIndex={index === position.section ? position.index : -1}
								drawnFrom={isInView ? Math.max(first, 0) : 0}
								drawnTo={isInView ? Math.min(last, rows) : 0}
								id={`${listId}-${index}`}
								key={section.name}
								onActiveChange={setActive}
								onPick={onPick}
								section={section}
								sectionIndex={index}
							/>
						);
					})}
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

			<PickerFooter cell={cell} skinTone={skinTone} />
		</div>
	);
}

function PickerFooter({ cell, skinTone }: PickerFooterProps) {
	const [isChoosingTone, setIsChoosingTone] = useState(false);
	const tonesRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);

	return (
		<div className="flex h-8 items-center gap-1 ps-1 text-sm pointer-coarse:h-10">
			{isChoosingTone ? (
				<ToggleButtonGroup
					aria-label="Skin tone"
					className="ms-auto"
					disallowEmptySelection
					isDetached
					onSelectionChange={(tones) => {
						setSkinTone(SKIN_TONES.find((tone) => tones.has(String(tone))) ?? 0);
						setIsChoosingTone(false);
						// The focus is here only when the keys chose: a press leaves it in the search field
						if (tonesRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
					}}
					ref={tonesRef}
					selectedKeys={[String(skinTone)]}
					size="sm"
				>
					{SKIN_TONES.map((tone) => (
						<ToggleButton
							aria-label={`${SKIN_TONE_LABELS[tone]} skin tone`}
							className="text-xl leading-none pointer-coarse:size-10"
							id={String(tone)}
							isIconOnly
							key={tone}
							preventFocusOnPress
							variant="ghost"
						>
							<UnicodeEmoji className="size-[1.2em]" emoji={SKIN_TONE_SAMPLES[tone] ?? ""} />
						</ToggleButton>
					))}
				</ToggleButtonGroup>
			) : (
				<div aria-hidden className="flex min-w-0 flex-1 items-center gap-2">
					{cell ? (
						<>
							<span className="flex size-7 shrink-0 items-center justify-center text-xl leading-none">
								<EmojiGlyph cell={cell} />
							</span>
							<span className="truncate">:{cell.label}:</span>
						</>
					) : null}
				</div>
			)}

			<Button
				aria-expanded={isChoosingTone}
				aria-label="Skin tone"
				className="text-xl leading-none pointer-coarse:size-10"
				isIconOnly
				onPress={() => setIsChoosingTone(!isChoosingTone)}
				preventFocusOnPress
				ref={buttonRef}
				size="sm"
				variant="ghost"
			>
				<UnicodeEmoji className="size-[1.2em]" emoji={SKIN_TONE_SAMPLES[skinTone] ?? ""} />
			</Button>
		</div>
	);
}

function EmojiGlyph({ cell }: { readonly cell: Suggestion }) {
	return typeof cell.insert === "string" ? (
		<UnicodeEmoji className="size-[1.2em]" decoding="async" emoji={cell.insert} />
	) : (
		<EmojiImage
			alt=""
			animated={cell.insert.type === "emoji" && cell.insert.animated}
			className="size-[1.2em] object-contain"
			decoding="async"
			fallback={<span className="max-w-full truncate px-0.5 text-[0.625rem] leading-none">{cell.label}</span>}
			id={cell.key}
		/>
	);
}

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

interface Section {
	readonly cells: readonly Suggestion[];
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

interface PickerFooterProps {
	readonly cell: Suggestion | undefined;
	readonly skinTone: SkinTone;
}

interface DrawnRows {
	readonly rows: ReadonlySet<number>;
	readonly section: Section;
}

interface EmojiSectionProps {
	readonly activeIndex: number;
	readonly drawnFrom: number;
	readonly drawnTo: number;
	readonly id: string;
	readonly onActiveChange: (position: Position) => void;
	readonly onPick: (content: MessageToken | string, withShift: boolean) => void;
	readonly section: Section;
	readonly sectionIndex: number;
}
