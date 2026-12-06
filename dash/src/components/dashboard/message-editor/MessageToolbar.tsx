import { Button, Popover, Toolbar, Tooltip } from "@heroui/react";
import clsx from "clsx";
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import At from "~icons/gravity-ui/at";
import CurlyBrackets from "~icons/gravity-ui/curly-brackets";
import FaceSmile from "~icons/gravity-ui/face-smile";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { MessageFormat } from "@/utils/message-format.ts";
import type { MessagePlaceholder, MessageToken } from "@/utils/message-tokens.ts";
import { loadEmojiData } from "./emoji-data.ts";
import { EmojiPicker } from "./EmojiPicker.tsx";
import { PickerSearch } from "./PickerSearch.tsx";
import { suggest, SuggestionList, type SuggestionSources } from "./suggestions.tsx";

// What the editor's autocomplete offers after `:`, `@` and `{`, for those who do not know to type them
export function MessageToolbar({
	className,
	emojis,
	format,
	labelId,
	onInsert,
	placeholders,
	roles,
}: MessageToolbarProps) {
	const id = useId();
	const hasRoles = format.roles && roles.length > 0;

	if (!format.emojis && !hasRoles && placeholders.length === 0) return null;

	const sources: SuggestionSources = { emojis, placeholders, roles, skinTone: 0, standardEmojis: [] };

	return (
		<Toolbar aria-labelledby={`${id} ${labelId}`} className={clsx("shrink-0 gap-0.5", className)}>
			{/* Named after the editor it inserts into: there is one toolbar for each on the page */}
			<span hidden id={id}>
				Insert into
			</span>

			{format.emojis ? (
				<ToolbarPicker icon={<FaceSmile />} label="Emojis" onInsert={onInsert} onIntent={loadEmojiData}>
					{(pick, shouldFocus) => <EmojiPicker shouldFocus={shouldFocus} emojis={emojis} onPick={pick} />}
				</ToolbarPicker>
			) : null}

			{hasRoles ? (
				<ToolbarPicker icon={<At />} label="Roles" onInsert={onInsert}>
					{(pick, shouldFocus) => (
						<TokenPicker shouldFocus={shouldFocus} label="Roles" onPick={pick} sources={sources} trigger="@" />
					)}
				</ToolbarPicker>
			) : null}

			{placeholders.length > 0 ? (
				<ToolbarPicker icon={<CurlyBrackets />} label="Placeholders" onInsert={onInsert}>
					{(pick, shouldFocus) => (
						<TokenPicker shouldFocus={shouldFocus} label="Placeholders" onPick={pick} sources={sources} trigger="{" />
					)}
				</ToolbarPicker>
			) : null}
		</Toolbar>
	);
}

function ToolbarPicker({ children, icon, label, onInsert, onIntent }: ToolbarPickerProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [isTouch, setIsTouch] = useState(false);

	return (
		<Popover isOpen={isOpen} onOpenChange={setIsOpen}>
			<Tooltip>
				<Button
					aria-label={label}
					className="text-muted pointer-coarse:size-10"
					isIconOnly
					onHoverStart={onIntent}
					onPress={(event) => setIsTouch(event.pointerType === "touch")}
					onPressStart={onIntent}
					size="sm"
					variant="ghost"
				>
					{icon}
				</Button>
				<Tooltip.Content>{label}</Tooltip.Content>
			</Tooltip>

			<Popover.Content className="max-w-[calc(100vw-1rem)]" placement="bottom end">
				<Popover.Dialog aria-label={label} className="p-2">
					{children((content, withShift) => {
						// With Shift, as in Discord, the picker stays open for the next one
						onInsert(content, !withShift);
						if (!withShift) setIsOpen(false);
					}, !isTouch)}
				</Popover.Dialog>
			</Popover.Content>
		</Popover>
	);
}

function TokenPicker({ label, onPick, shouldFocus, sources, trigger }: TokenPickerProps) {
	const [query, setQuery] = useState("");
	const [index, setIndex] = useState(0);
	const listId = useId();

	const suggestions = suggest(trigger, query, sources);
	const activeIndex = Math.min(index, suggestions.length - 1);
	const active = suggestions[activeIndex];

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Enter") {
			// The pick moves the focus to the editor, where the key would go on to break the line
			event.preventDefault();
			if (active) onPick(active.insert, event.shiftKey);
		} else if (suggestions.length > 0 && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
			event.preventDefault();
			setIndex((activeIndex + (event.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length);
		}
	}

	return (
		<div className="flex max-h-80 w-72 max-w-full flex-col gap-2">
			<PickerSearch
				activeId={active ? `${listId}-${activeIndex}` : undefined}
				shouldFocus={shouldFocus}
				label={`Search ${label.toLowerCase()}`}
				listId={suggestions.length > 0 ? listId : undefined}
				onKeyDown={handleKeyDown}
				onQueryChange={(next) => {
					setQuery(next);
					setIndex(0);
				}}
				query={query}
			/>

			{suggestions.length > 0 ? (
				// A press keeps the focus in the search field, which is where the keys are
				<div
					className="overflow-y-auto overscroll-contain"
					onMouseDown={(event) => event.preventDefault()}
					role="presentation"
				>
					<SuggestionList
						activeIndex={activeIndex}
						id={listId}
						label={label}
						onActiveChange={setIndex}
						onPick={(suggestion, withShift) => onPick(suggestion.insert, withShift)}
						suggestions={suggestions}
					/>
				</div>
			) : (
				<p className="py-6 text-center text-sm text-muted">No {label.toLowerCase()} found</p>
			)}
		</div>
	);
}

type Pick = (content: MessageToken | string, withShift: boolean) => void;

interface MessageToolbarProps {
	readonly className?: string;
	readonly emojis: readonly Emoji[];
	// What Discord renders in the field: there is a button only for that
	readonly format: MessageFormat;
	// Of the label of the editor, which names the toolbar too
	readonly labelId: string;
	readonly onInsert: (content: MessageToken | string, andFocus: boolean) => void;
	readonly placeholders: readonly MessagePlaceholder[];
	readonly roles: readonly Role[];
}

interface ToolbarPickerProps {
	readonly children: (pick: Pick, shouldFocus: boolean) => ReactNode;
	readonly icon: ReactNode;
	readonly label: string;
	readonly onInsert: MessageToolbarProps["onInsert"];
	// The pointer is on the button, or pressing it: what its picker needs can be fetched
	readonly onIntent?: () => void;
}

interface TokenPickerProps {
	readonly label: string;
	readonly onPick: Pick;
	readonly shouldFocus: boolean;
	readonly sources: SuggestionSources;
	readonly trigger: "@" | "{";
}
