import { Button, Spinner, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { useSelector } from "@tanstack/react-store";
import {
	type Dispatch,
	type KeyboardEvent,
	memo,
	type ReactElement,
	useEffect,
	useId,
	useMemo,
	useReducer,
	useRef,
	useState,
} from "react";
import {
	emojiStore,
	loadEmojiData,
	setSkinTone,
	SKIN_TONES,
	type SkinTone,
} from "@/modules/dashboard/messages/editor/emoji-data.ts";
import { PickerSearch } from "@/modules/dashboard/messages/editor/picker-search.tsx";
import {
	COLUMNS,
	FIRST,
	initialPickerState,
	move,
	type PickerEvent,
	pickerReducer,
} from "@/modules/dashboard/messages/editor/picker-state.ts";
import { hasPointerMoved } from "@/modules/dashboard/messages/editor/pointer-move.ts";
import {
	findEmojis,
	serverEmoji,
	standardEmoji,
	type Suggestion,
} from "@/modules/dashboard/messages/editor/suggestions.tsx";
import { EmojiImage, UnicodeEmoji } from "@/modules/dashboard/messages/emoji-image.tsx";
import type { MessageToken } from "@/modules/dashboard/messages/message-tokens.ts";
import type { Emoji } from "@/utils/discord.ts";

const CELL_HEIGHT = 40;
const HEADING_HEIGHT = 28;
const LIST_HEIGHT = 288;
const DRAWN_ROWS_AROUND = 4;
// A scroll of this many rows or more between two frames is passing by: what it passes is not drawn
const PASSING_ROWS = 3;
const SETTLE_DELAY = 120;

const SKIN_TONE_SAMPLES = ["👏", "👏🏻", "👏🏼", "👏🏽", "👏🏾", "👏🏿"];
const SKIN_TONE_LABELS = ["No", "Light", "Medium-light", "Medium", "Medium-dark", "Dark"];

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

// The images that are drawn stay as they are when a scroll draws the next rows
const MemoizedEmojiGlyph = memo(EmojiGlyph);

// A row has its images once it is in view or about to be, and keeps them: each is a file to fetch and parse
function EmojiSection({
	activeIndex,
	dispatch,
	drawnFrom,
	drawnTo,
	id,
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

	const renderCell = (cell: Suggestion, index: number, isActive: boolean) => (
		// oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the keys are those of the search field, which points here
		<div
			aria-label={cell.label}
			aria-selected={isActive}
			className="flex h-10 cursor-pointer scroll-mt-7 items-center justify-center rounded-lg text-2xl leading-none data-[active=true]:bg-default"
			data-active={isActive}
			id={`${id}-${index}`}
			key={cell.key}
			onClick={(event) => onPick(cell.insert, event.shiftKey)}
			onPointerMove={() => {
				if (!isActive && hasPointerMoved()) {
					dispatch({ position: { index, section: sectionIndex }, type: "pointed" });
				}
			}}
			// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an `<option>` cannot hold an image
			role="option"
			tabIndex={-1}
		>
			{drawnRows.has(Math.floor(index / COLUMNS)) ? <MemoizedEmojiGlyph cell={cell} /> : null}
		</div>
	);

	const activeCell = section.cells[activeIndex];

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

			<EmojiCells
				activeCell={activeCell && renderCell(activeCell, activeIndex, true)}
				activeIndex={activeIndex}
				cells={section.cells.map((cell, index) => renderCell(cell, index, false))}
			/>
		</div>
	);
}

const MemoizedEmojiSection = memo(EmojiSection);

// The `cells` are all made as inactive ones, and made again only when they change: moving the active one renders two of the
// hundreds. In a component of its own, as the section makes its elements again with every `activeIndex` it puts in them.
function EmojiCells({ activeCell, activeIndex, cells }: EmojiCellsProps) {
	return (
		<div className="grid grid-cols-8">{cells.map((cell, index) => (index === activeIndex ? activeCell : cell))}</div>
	);
}

function isDrawn(rows: ReadonlySet<number>, from: number, to: number) {
	for (let row = from; row < to; row++) {
		if (!rows.has(row)) return false;
	}

	return true;
}

export function EmojiPicker({ emojis, onPick, shouldFocus }: EmojiPickerProps) {
	const { categories, emojis: standardEmojis, skinTone, status } = useSelector(emojiStore);
	const [state, dispatch] = useReducer(pickerReducer, initialPickerState);
	const { query } = state;
	const [settledRows, setSettledRows] = useState(0);
	// A ref: nothing is rendered while the scroll is passing by
	const scroll = useRef<ListScroll>({ rows: 0, status: "settled" });
	const scrollerRef = useRef<HTMLDivElement>(null);
	const searchRef = useRef<HTMLInputElement>(null);
	const listId = useId();

	useEffect(() => () => stopTimer(scroll.current), []);

	function settle(rows: number) {
		stopTimer(scroll.current);
		scroll.current = { rows, status: "settled" };
		setSettledRows(rows);
	}

	function handleScroll(scrollTop: number) {
		const rows = Math.floor(scrollTop / CELL_HEIGHT);

		if (Math.abs(rows - scroll.current.rows) < PASSING_ROWS) {
			settle(rows);
			return;
		}

		stopTimer(scroll.current);
		scroll.current = { rows, status: "passing", timer: window.setTimeout(() => settle(rows), SETTLE_DELAY) };
	}

	const search = query.trim().toLowerCase().replaceAll(":", "").replaceAll(/\s+/g, "_");

	// A section is rendered again, and its drawn rows start over, when it is another object
	const sections = useMemo<Section[]>(
		() =>
			(search
				? [{ cells: findEmojis(emojis, standardEmojis, search, skinTone), name: "Results" }]
				: [
						{ cells: emojis.map(serverEmoji), name: "This server" },
						...categories.map((category) => ({
							cells: category.emojis.map((emoji) => standardEmoji(emoji, skinTone)),
							name: category.name,
						})),
					]
			).filter((section) => section.cells.length > 0),
		[search, emojis, categories, standardEmojis, skinTone],
	);

	let top = 0;
	const sectionTops = sections.map((section) => {
		const rowsTop = top + HEADING_HEIGHT;
		top = rowsTop + Math.ceil(section.cells.length / COLUMNS) * CELL_HEIGHT;
		return rowsTop;
	});

	const position = sections[state.position.section]?.cells[state.position.index] ? state.position : FIRST;
	const cell = sections[position.section]?.cells[position.index];
	const activeId = cell ? `${listId}-${position.section}-${position.index}` : undefined;

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") {
			// The pick moves the focus to the editor, where the key would go on to break the line
			event.preventDefault();
			if (cell) onPick(cell.insert, event.shiftKey);
			return;
		}

		const isVertical = event.key === "ArrowDown" || event.key === "ArrowUp";
		const isHorizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
		if (!isVertical && !(isHorizontal && state.status === "grid")) return;

		event.preventDefault();
		if (!cell) return;

		const next = move(sections, position, event.key);
		dispatch({ position: next, type: "moved" });
		// Every cell is in the page, drawn or not. The pointer never scrolls the list: it is on a cell in view
		if (next !== position) {
			document.querySelector(`#${listId}-${next.section}-${next.index}`)?.scrollIntoView({ block: "nearest" });
		}
	}

	return (
		<div className="flex w-80 max-w-full flex-col gap-2">
			<PickerSearch
				activeId={activeId}
				inputRef={searchRef}
				label="Search emojis"
				listId={listId}
				onKeyDown={handleKeyDown}
				onQueryChange={(next) => {
					dispatch({ query: next, type: "typed" });
					settle(0);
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
				<div aria-label="Emojis" id={listId} role="listbox">
					{sections.map((section, index) => {
						const rows = Math.ceil(section.cells.length / COLUMNS);
						const first =
							Math.floor((settledRows * CELL_HEIGHT - (sectionTops[index] ?? 0)) / CELL_HEIGHT) - DRAWN_ROWS_AROUND;
						const last = first + Math.ceil(LIST_HEIGHT / CELL_HEIGHT) + 1 + 2 * DRAWN_ROWS_AROUND;
						// The same two numbers for every section that is not in view, which is then not rendered again
						const isInView = last > 0 && first < rows;

						return (
							<MemoizedEmojiSection
								activeIndex={index === position.section ? position.index : -1}
								dispatch={dispatch}
								drawnFrom={isInView ? Math.max(first, 0) : 0}
								drawnTo={isInView ? Math.min(last, rows) : 0}
								id={`${listId}-${index}`}
								key={section.name}
								onPick={onPick}
								section={section}
								sectionIndex={index}
							/>
						);
					})}
				</div>

				{status === "loading" ? (
					<output className="flex items-center justify-center gap-2 py-6 text-sm text-muted">
						<Spinner color="current" size="sm" />
						Loading the standard emojis…
					</output>
				) : status === "failed" ? (
					<div className="flex flex-col items-center gap-2 py-6 text-sm" role="alert">
						The standard emojis could not be loaded.
						<Button
							onPress={(event) => {
								// The button goes away. The focus is on it only when the keys pressed it: a press leaves it in the search field
								if (event.target === document.activeElement) searchRef.current?.focus();
								loadEmojiData();
							}}
							preventFocusOnPress
							size="sm"
							variant="secondary"
						>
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

function stopTimer(scroll: ListScroll) {
	if (scroll.status === "passing") clearTimeout(scroll.timer);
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

interface Section {
	readonly cells: readonly Suggestion[];
	readonly name: string;
}

type ListScroll =
	| { readonly rows: number; readonly status: "passing"; readonly timer: number }
	| { readonly rows: number; readonly status: "settled" };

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

interface EmojiCellsProps {
	readonly activeCell: ReactElement | undefined;
	readonly activeIndex: number;
	readonly cells: readonly ReactElement[];
}

interface EmojiSectionProps {
	readonly activeIndex: number;
	readonly dispatch: Dispatch<PickerEvent>;
	readonly drawnFrom: number;
	readonly drawnTo: number;
	readonly id: string;
	readonly onPick: (content: MessageToken | string, withShift: boolean) => void;
	readonly section: Section;
	readonly sectionIndex: number;
}
