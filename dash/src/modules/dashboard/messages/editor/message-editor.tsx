import { inputGroupVariants } from "@heroui/styles";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { EditorRefPlugin } from "@lexical/react/LexicalEditorRefPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { PlainTextPlugin } from "@lexical/react/LexicalPlainTextPlugin";
import { useHydrated } from "@tanstack/react-router";
import clsx from "clsx";
import {
	$addUpdateTag,
	$createTextNode,
	$getNearestNodeFromDOMNode,
	$getNodeByKey,
	$getRoot,
	$getSelection,
	$hasUpdateTag,
	$isRangeSelection,
	$setSelection,
	CLICK_COMMAND,
	COMMAND_PRIORITY_BEFORE_EDITOR,
	COMMAND_PRIORITY_LOW,
	CONTROLLED_TEXT_INSERTION_COMMAND,
	COPY_COMMAND,
	CUT_COMMAND,
	CUT_TAG,
	DRAGSTART_COMMAND,
	DROP_COMMAND,
	HISTORY_PUSH_TAG,
	INSERT_LINE_BREAK_COMMAND,
	INSERT_PARAGRAPH_COMMAND,
	KEY_ENTER_COMMAND,
	type LexicalEditor,
	LineBreakNode,
	mergeRegister,
	PASTE_COMMAND,
	SKIP_DOM_SELECTION_TAG,
} from "lexical";
import {
	type ComponentProps,
	type FocusEvent,
	useEffect,
	useEffectEvent,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
} from "react";
import { labelId } from "@/components/form/label.tsx";
import { loadEmojiData } from "@/modules/dashboard/messages/editor/emoji-data.ts";
import { markdownCss } from "@/modules/dashboard/messages/editor/markdown-css.ts";
import { registerMarkdownShortcuts } from "@/modules/dashboard/messages/editor/markdown-shortcuts.ts";
import { useMessageAutocomplete } from "@/modules/dashboard/messages/editor/message-autocomplete.tsx";
import { MessageTokenNode } from "@/modules/dashboard/messages/editor/message-token-node.tsx";
import { MessageTokenContext, MessageTokenView } from "@/modules/dashboard/messages/editor/message-token-view.tsx";
import { MessageToolbar } from "@/modules/dashboard/messages/editor/message-toolbar.tsx";
import {
	$insertContent,
	$setMessage,
	MERGE_DELAY,
	type ProjectionOptions,
	registerProjection,
	styledPieces,
} from "@/modules/dashboard/messages/editor/projection.ts";
import { MESSAGE_FORMATS, type MessageFormat } from "@/modules/dashboard/messages/message-format.ts";
import {
	type MessagePlaceholder,
	type MessageToken,
	normalizeNewlines,
} from "@/modules/dashboard/messages/message-tokens.ts";
import type { Emoji, Role } from "@/utils/discord.ts";

const COUNTER_THRESHOLD = 0.1;
const NONE: readonly never[] = [];
const INSERTION_TAG = "insertion";

const numberFormat = new Intl.NumberFormat("en");

/**
 * A message box with Discord's formatting, mentions, emojis and placeholders. It checks nothing itself: the form's
 * schema checks the value and reports its errors under the field, which passes them on in the aria props. The counter
 * shows how many characters are left near `max`.
 */
export function MessageEditor({
	"aria-describedby": describedBy,
	"aria-invalid": ariaInvalid,
	emojis = NONE,
	id,
	format = MESSAGE_FORMATS.content,
	max,
	onBlur,
	placeholder,
	placeholders,
	roles = NONE,
	setValue,
	value,
}: MessageEditorProps) {
	const hydrated = useHydrated();
	const editorRef = useRef<LexicalEditor>(null);
	const counterId = useId();

	const options = useMemo<ProjectionOptions>(
		() => ({ format, placeholderNames: new Set(placeholders.map((placeholder) => placeholder.name)) }),
		[format, placeholders],
	);
	const remaining = max - value.length;
	const showCounter = remaining <= max * COUNTER_THRESHOLD;
	const isInvalid = ariaInvalid === true || remaining < 0;

	const group = inputGroupVariants({ fullWidth: true, variant: "secondary" });
	const describedIds = clsx(describedBy, showCounter && counterId);
	const field = {
		"aria-describedby": describedIds || undefined,
		"aria-invalid": isInvalid || undefined,
		"aria-labelledby": labelId(id),
		"aria-multiline": format.multiline,
		className: group.input({
			className: format.multiline
				? "block max-h-256 min-h-[calc(2lh+1rem)] w-0 min-w-full overflow-y-auto wrap-anywhere whitespace-pre-wrap"
				: "block h-[calc(1lh+1rem)] w-0 min-w-full overflow-hidden whitespace-pre!",
		}),
		"data-slot": "input-group-input",
		onBlur,
	};

	function handleFocus(event: FocusEvent<HTMLDivElement>) {
		// React passes on the focus of the toolbar's popovers too, which are elsewhere in the page. Loading then would take
		// the emoji picker's "Try again" away as it gets the focus, before it is pressed
		if (format.emojis && event.currentTarget.contains(event.target)) loadEmojiData();
	}

	function insert(content: MessageToken | string, andFocus: boolean) {
		const editor = editorRef.current;
		if (!editor) return;

		editor.update(
			() => {
				const selection = $getSelection() ?? $getRoot().selectEnd();
				if ($isRangeSelection(selection)) $insertContent(selection, content, format.spaced);
			},
			// The focus is in the picker: the selection of the page stays there until the editor takes the focus back
			{ discrete: true, tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] },
		);

		if (andFocus) editor.focus();
	}

	return (
		<div className="relative w-full max-w-3xl">
			{/* What the label points to: it hands the focus to the editor */}
			<textarea
				aria-hidden
				autoComplete="off"
				className="sr-only"
				id={id}
				onChange={() => {}}
				onFocus={() => editorRef.current?.focus()}
				tabIndex={-1}
				value={value}
			/>

			<div
				className={group.base({ className: format.multiline ? "flex-col items-stretch" : "flex-wrap" })}
				data-invalid={isInvalid || undefined}
				onClick={(event) => {
					if (event.target === event.currentTarget) editorRef.current?.focus();
				}}
				onFocus={handleFocus}
				role="presentation"
			>
				<div className={clsx("relative flex-1", format.multiline ? "min-w-0" : "min-w-[min(11rem,100%)]")}>
					<MessageTokenContext value={{ placeholders, roles }}>
						{hydrated ? (
							<LexicalComposer
								initialConfig={{
									editorState: () => {
										$setMessage(value, options);
									},
									namespace: id,
									nodes: [MessageTokenNode],
									// Lexical drops the update that failed and keeps the text, where a thrown error would not
									onError: (error) => console.error(error),
								}}
							>
								<EditorRefPlugin editorRef={editorRef} />
								<HistoryPlugin delay={MERGE_DELAY} />
								<Editor
									emojis={emojis}
									field={field}
									options={options}
									placeholder={placeholder}
									placeholders={placeholders}
									roles={roles}
									setValue={setValue}
									value={value}
								/>
							</LexicalComposer>
						) : (
							// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<textarea>` cannot show the tokens
							<div {...field} aria-readonly role="textbox">
								<StaticMessage message={normalizeNewlines(value)} options={options} placeholder={placeholder} />
							</div>
						)}
					</MessageTokenContext>
				</div>

				<MessageToolbar
					className={format.multiline ? "m-1 self-end" : "ms-auto me-0.5"}
					emojis={emojis}
					format={format}
					labelId={labelId(id)}
					onInsert={insert}
					placeholders={placeholders}
					roles={roles}
				/>
			</div>

			{showCounter ? (
				<div className="mt-1 flex gap-2 px-1 text-xs">
					<span
						className={clsx("ms-auto tabular-nums", remaining < 0 ? "text-danger-soft-foreground" : "text-muted")}
						id={counterId}
					>
						<span aria-hidden>{numberFormat.format(remaining)}</span>
						<span className="sr-only">
							{remaining < 0
								? `${numberFormat.format(-remaining)} characters over the limit`
								: `${numberFormat.format(remaining)} characters left`}
						</span>
					</span>
				</div>
			) : null}
		</div>
	);
}

function StaticMessage({ message, options, placeholder }: StaticMessageProps) {
	return (
		<p dir="auto">
			{message ? (
				styledPieces(message, options).map((piece, index) =>
					piece.type === "text" ? (
						// oxlint-disable-next-line react/no-array-index-key -- the pieces are never reordered
						<span key={index} style={markdownCss(piece.styles).style}>
							{piece.text}
						</span>
					) : piece.type === "break" ? (
						// oxlint-disable-next-line react/no-array-index-key -- the pieces are never reordered
						<br key={index} />
					) : (
						// oxlint-disable-next-line react/no-array-index-key -- the pieces are never reordered
						<span key={index}>
							<MessageTokenView token={piece.token} />
						</span>
					),
				)
			) : (
				<span className="text-field-placeholder">{placeholder}</span>
			)}
			{/* A line break that ends a block makes no line: Lexical adds one for it too */}
			{message.endsWith("\n") ? <br /> : null}
		</p>
	);
}

function Editor({ emojis, field, options, placeholder, placeholders, roles, setValue, value }: EditorProps) {
	const [editor] = useLexicalComposerContext();
	const { format } = options;
	const { activeId, listId, menu } = useMessageAutocomplete({ emojis, format, placeholders, roles });
	// The value the editor was last given, or the one it last reported
	const held = useRef(value);

	useLayoutEffect(() => {
		if (value === held.current) return;

		held.current = value;
		editor.update(() => {
			const paragraph = $setMessage(value, options);

			// Selecting inside an editor that is not focused would move the focus into it
			if (editor.getRootElement()?.contains(document.activeElement)) {
				paragraph.selectEnd();
			} else {
				$setSelection(null);
			}
		});
	}, [editor, value, options]);

	const onText = useEffectEvent((text: string) => {
		if (text !== normalizeNewlines(held.current)) {
			held.current = text;
			setValue(text);
		}
	});

	useEffect(() => registerProjection(editor, options, onText), [editor, options]);
	useEffect(
		() => (format.markdown === "off" ? undefined : registerMarkdownShortcuts(editor)),
		[editor, format.markdown],
	);
	useEffect(() => registerTokenClicks(editor), [editor]);
	useEffect(() => registerPlainTextClipboard(editor), [editor]);
	useEffect(
		() => (format.multiline ? undefined : registerSingleLine(editor, format.spaced)),
		[editor, format.multiline, format.spaced],
	);

	return (
		<>
			<PlainTextPlugin
				contentEditable={
					<ContentEditable
						{...field}
						aria-haspopup="listbox"
						aria-placeholder={placeholder}
						ariaActiveDescendant={activeId}
						ariaAutoComplete="list"
						ariaControls={listId}
						placeholder={
							<div className="pointer-events-none absolute inset-x-0 top-0 truncate px-3 py-2 text-base text-field-placeholder select-none sm:text-sm">
								{placeholder}
							</div>
						}
					/>
				}
				ErrorBoundary={LexicalErrorBoundary}
			/>

			{menu}
		</>
	);
}

// A token is not editable, so the browser does not place the caret for a press on one
function registerTokenClicks(editor: LexicalEditor) {
	return editor.registerCommand(
		CLICK_COMMAND,
		(event) => {
			const node = event.target instanceof Node ? $getNearestNodeFromDOMNode(event.target) : null;
			const element = node instanceof MessageTokenNode ? editor.getElementByKey(node.getKey()) : null;
			if (!node || !element) return false;

			const { left, width } = element.getBoundingClientRect();

			if (event.clientX < left + width / 2) {
				node.selectPrevious();
			} else {
				node.selectNext(0, 0);
			}

			return true;
		},
		COMMAND_PRIORITY_LOW,
	);
}

// A token is an empty element in the HTML Lexical copies, and its label in what the browser drags: both carry the
// codes instead
function registerPlainTextClipboard(editor: LexicalEditor) {
	const $copy = (event: ClipboardEvent | KeyboardEvent | null) => {
		const selection = $getSelection();
		if (!(event instanceof ClipboardEvent) || !event.clipboardData || !selection || selection.isCollapsed()) {
			return false;
		}

		event.preventDefault();
		event.clipboardData.setData("text/plain", selection.getTextContent());
		return true;
	};

	return mergeRegister(
		editor.registerCommand(COPY_COMMAND, $copy, COMMAND_PRIORITY_LOW),
		editor.registerCommand(
			CUT_COMMAND,
			(event) => {
				const selection = $getSelection();
				if (!$isRangeSelection(selection) || !$copy(event)) return false;

				$addUpdateTag(CUT_TAG);
				selection.removeText();
				return true;
			},
			COMMAND_PRIORITY_LOW,
		),
		editor.registerCommand(
			DRAGSTART_COMMAND,
			(event) => {
				const selection = $getSelection();

				if (event.dataTransfer && selection && !selection.isCollapsed()) {
					event.dataTransfer.clearData();
					event.dataTransfer.setData("text/plain", selection.getTextContent());
				}

				return false;
			},
			COMMAND_PRIORITY_LOW,
		),
	);
}

function registerSingleLine(editor: LexicalEditor, spaced: boolean) {
	// For a command sent outside an update, as a paste is, Lexical runs the listeners of each priority in an update of
	// their own, and drops its tags if it changes nothing. Right before the editor's own listener, which inserts, the tag
	// is always on the update of the insertion
	const $markInsertion = () => {
		$addUpdateTag(INSERTION_TAG);
		return false;
	};

	return mergeRegister(
		editor.registerCommand(
			KEY_ENTER_COMMAND,
			(event) => {
				event?.preventDefault();
				return true;
			},
			COMMAND_PRIORITY_LOW,
		),
		editor.registerCommand(INSERT_LINE_BREAK_COMMAND, () => true, COMMAND_PRIORITY_LOW),
		editor.registerCommand(INSERT_PARAGRAPH_COMMAND, () => true, COMMAND_PRIORITY_LOW),
		editor.registerCommand(PASTE_COMMAND, $markInsertion, COMMAND_PRIORITY_BEFORE_EDITOR),
		editor.registerCommand(DROP_COMMAND, $markInsertion, COMMAND_PRIORITY_BEFORE_EDITOR),
		editor.registerCommand(
			CONTROLLED_TEXT_INSERTION_COMMAND,
			(payload) => typeof payload !== "string" && payload.dataTransfer !== null && $markInsertion(),
			COMMAND_PRIORITY_BEFORE_EDITOR,
		),
		editor.registerNodeTransform(LineBreakNode, (node) => {
			// A line break that was already in the value stays: the transform also runs on those next to what a paste or a
			// drop changes
			if (!$hasUpdateTag(INSERTION_TAG) || editor.getEditorState().read(() => $getNodeByKey(node.getKey()))) return;

			if (spaced) node.replace($createTextNode(" "));
			else node.remove();
		}),
	);
}

interface MessageEditorProps {
	readonly "aria-describedby"?: string | undefined;
	readonly "aria-invalid"?: boolean | undefined;
	readonly emojis?: readonly Emoji[];
	/** The label is the caller's, with the id `labelId(id)`: it names the editor. */
	readonly id: string;
	readonly format?: MessageFormat;
	/** Where the counter of the characters left counts down to. The schema enforces it. */
	readonly max: number;
	onBlur?(): void;
	readonly placeholder: string;
	readonly placeholders: readonly MessagePlaceholder[];
	readonly roles?: readonly Role[];
	setValue(value: string): void;
	readonly value: string;
}

interface EditorProps extends Pick<MessageEditorProps, "placeholder" | "placeholders" | "setValue" | "value"> {
	readonly emojis: readonly Emoji[];
	readonly field: ComponentProps<"div">;
	readonly options: ProjectionOptions;
	readonly roles: readonly Role[];
}

interface StaticMessageProps {
	readonly message: string;
	readonly options: ProjectionOptions;
	readonly placeholder: string;
}
