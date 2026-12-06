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
	$isRangeSelection,
	$setSelection,
	CLICK_COMMAND,
	COMMAND_PRIORITY_CRITICAL,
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
import { useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { EmbedBuilderField, SettingField } from "@/lib/setting-field.ts";
import { MESSAGE_FORMATS, type MessageFormat } from "@/utils/message-format.ts";
import { type MessagePlaceholder, type MessageToken, normalizeNewlines, parseMessage } from "@/utils/message-tokens.ts";
import { loadEmojiData } from "./emoji-data.ts";
import { markdownCss, styledPieces } from "./markdown-css.ts";
import { registerMarkdownShortcuts } from "./markdown-shortcuts.ts";
import { useMessageAutocomplete } from "./MessageAutocomplete.tsx";
import { MessageTokenNode } from "./MessageTokenNode.tsx";
import { MessageTokenContext, MessageTokenView } from "./MessageTokenView.tsx";
import { MessageToolbar } from "./MessageToolbar.tsx";
import {
	$insertContent,
	$setMessage,
	EXTERNAL_VALUE_TAG,
	type ProjectionOptions,
	registerProjection,
} from "./projection.ts";

// How close to the limit the counter appears, as a share of the limit
const COUNTER_THRESHOLD = 0.1;

const numberFormat = new Intl.NumberFormat("en");

export function MessageEditor({
	emojis,
	emulateInput = false,
	id,
	format = MESSAGE_FORMATS.content,
	max,
	min,
	placeholder,
	placeholders,
	required = false,
	roles,
	setValue,
	value,
}: MessageEditorProps) {
	const hydrated = useHydrated();
	const wrapperRef = useRef<HTMLDivElement>(null);
	const proxyRef = useRef<HTMLTextAreaElement>(null);
	const editorRef = useRef<LexicalEditor>(null);
	const [wasReported, setWasReported] = useState(false);
	const errorId = useId();
	const counterId = useId();

	const options = useMemo<ProjectionOptions>(
		() => ({ format, placeholderNames: new Set(placeholders.map((placeholder) => placeholder.name)) }),
		[format, placeholders],
	);
	const remaining = max - value.length;
	const error =
		required && value.length === 0
			? "Fill in this field."
			: value.length > 0 && value.length < min
				? `Use at least ${numberFormat.format(min)} characters (currently ${numberFormat.format(value.length)}).`
				: remaining < 0
					? `Use ${numberFormat.format(max)} characters or fewer (currently ${numberFormat.format(value.length)}).`
					: null;
	const showError = wasReported && error !== null;
	const showCounter = remaining <= max * COUNTER_THRESHOLD;
	const isInvalid = showError || remaining < 0;

	useLayoutEffect(() => {
		proxyRef.current?.setCustomValidity(error ?? "");
	}, [error]);

	// The box is the group, as it is for an input with a button in it: the text in it has no border of its own
	const group = inputGroupVariants({ fullWidth: true, variant: "secondary" });
	const field = {
		"aria-describedby": clsx(showError && errorId, showCounter && counterId) || undefined,
		"aria-invalid": isInvalid || undefined,
		"aria-labelledby": `${id}-label`,
		"aria-multiline": !emulateInput,
		"aria-required": required || undefined,
		className: group.input({
			className: emulateInput
				? "block h-[calc(1lh+1rem)] w-0 min-w-full overflow-hidden whitespace-pre!"
				: "block max-h-256 min-h-[calc(2lh+1rem)] w-0 min-w-full overflow-y-auto wrap-anywhere whitespace-pre-wrap",
		}),
		"data-slot": "input-group-input",
	};

	// Where the caret last was, or at the end of a message it was never in
	function insert(content: MessageToken | string, andFocus: boolean) {
		const editor = editorRef.current;
		if (!editor) return;

		editor.update(
			() => {
				const selection = $getSelection() ?? $getRoot().selectEnd();
				if ($isRangeSelection(selection)) $insertContent(selection, content, format.spaced);
			},
			// An undo step of its own, whatever was typed right before. The focus is in the picker: the selection of the
			// page stays there too, until the editor takes the focus back.
			{ discrete: true, tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] },
		);

		if (andFocus) editor.focus();
	}

	return (
		<div className="relative w-full max-w-3xl" ref={wrapperRef}>
			{/* What the form submits and validates, and what the label points to: a `<div>` can be none of those */}
			<textarea
				aria-hidden
				autoComplete="off"
				className="sr-only"
				id={id}
				name={id}
				onChange={() => {}}
				onFocus={() => editorRef.current?.focus()}
				onInvalid={(event) => {
					// Shown below the editor instead of in the browser's bubble, which would point at this hidden element
					event.preventDefault();
					setWasReported(true);

					if (event.currentTarget.form?.querySelector(":invalid:not(fieldset)") === event.currentTarget) {
						editorRef.current?.focus();
						wrapperRef.current?.scrollIntoView({ block: "center" });
					}
				}}
				ref={proxyRef}
				tabIndex={-1}
				value={value}
			/>

			<div
				className={group.base({
					// The toolbar is under the text, inside the box: in a single line, only where there is no room beside it
					className: emulateInput ? "flex-wrap" : "flex-col items-stretch",
				})}
				data-invalid={isInvalid || undefined}
				// The box around the toolbar looks like part of the text field: a press there goes to the text
				onClick={(event) => {
					if (event.target === event.currentTarget) editorRef.current?.focus();
				}}
				onFocus={format.emojis ? loadEmojiData : undefined}
				role="presentation"
			>
				<div className={clsx("relative flex-1", emulateInput ? "min-w-[min(11rem,100%)]" : "min-w-0")}>
					<MessageTokenContext value={{ placeholders, roles }}>
						{hydrated ? (
							<LexicalComposer
								initialConfig={{
									editorState: () => {
										$setMessage(value, options);
									},
									namespace: id,
									nodes: [MessageTokenNode],
									// Lexical drops the update that failed and keeps what was typed, where a thrown error would not
									onError: (error) => console.error(error),
								}}
							>
								<EditorRefPlugin editorRef={editorRef} />
								<HistoryPlugin />
								<Editor
									emojis={emojis}
									field={field}
									format={format}
									isSingleLine={emulateInput}
									options={options}
									placeholder={placeholder}
									placeholders={placeholders}
									roles={roles}
									setValue={setValue}
									value={value}
								/>
							</LexicalComposer>
						) : (
							// The same box and tokens as the editor that replaces it once the page is interactive
							// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a `<textarea>` cannot show the tokens
							<div {...field} aria-readonly role="textbox">
								<StaticMessage message={normalizeNewlines(value)} options={options} placeholder={placeholder} />
							</div>
						)}
					</MessageTokenContext>
				</div>

				<MessageToolbar
					className={emulateInput ? "ms-auto me-0.5" : "m-1 self-end"}
					emojis={emojis}
					format={format}
					labelId={`${id}-label`}
					onInsert={insert}
					placeholders={placeholders}
					roles={roles}
				/>
			</div>

			{showError || showCounter ? (
				<div className="mt-1 flex gap-2 px-1 text-xs">
					{showError ? (
						<span className="text-danger-soft-foreground" id={errorId}>
							{error}
						</span>
					) : null}

					{showCounter ? (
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
					) : null}
				</div>
			) : null}
		</div>
	);
}

function StaticMessage({ message, options, placeholder }: StaticMessageProps) {
	return (
		<p dir="auto">
			{message ? (
				styledPieces(parseMessage(message, options.placeholderNames, options.format), options.format.markdown).map(
					(piece, index) =>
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
			{/* A line break that ends a block is not a line: Lexical adds one for it too */}
			{message.endsWith("\n") ? <br /> : null}
		</p>
	);
}

function Editor({
	emojis,
	field,
	format,
	isSingleLine,
	options,
	placeholder,
	placeholders,
	roles,
	setValue,
	value,
}: EditorProps) {
	const [editor] = useLexicalComposerContext();
	const { activeId, listId, menu } = useMessageAutocomplete({ emojis, format, placeholders, roles });
	// What the editor holds: the value it was last given, or the one it last reported
	const held = useRef(value);

	useLayoutEffect(() => {
		if (value === held.current) return;

		held.current = value;
		editor.update(() => {
			$addUpdateTag(EXTERNAL_VALUE_TAG);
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
		() => (isSingleLine ? registerSingleLine(editor, format.spaced) : undefined),
		[editor, isSingleLine, format.spaced],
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

// Lexical also puts its own HTML on the clipboard, in which a token is an empty element, and a drag carries what the
// browser reads from the page, in which a token is its label: both carry the codes instead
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
	// A line break that was already in the value stays. One that is pasted or dropped is one that an update made by
	// the commands that insert text from outside adds: such an update also runs the transform on the line breaks
	// next to what it changes. It becomes a space, or nothing where the field takes none, as in an `<input>` of
	// text and in one of a URL.
	let isInserting = false;

	const markInsertion = () => {
		isInserting = true;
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
		editor.registerCommand(PASTE_COMMAND, markInsertion, COMMAND_PRIORITY_CRITICAL),
		editor.registerCommand(DROP_COMMAND, markInsertion, COMMAND_PRIORITY_CRITICAL),
		editor.registerCommand(
			CONTROLLED_TEXT_INSERTION_COMMAND,
			(payload) => typeof payload !== "string" && payload.dataTransfer !== null && markInsertion(),
			COMMAND_PRIORITY_CRITICAL,
		),
		editor.registerNodeTransform(LineBreakNode, (node) => {
			const isNew = editor.getEditorState().read(() => $getNodeByKey(node.getKey())) === null;
			if (!isInserting || !isNew) return;

			if (spaced) node.replace($createTextNode(" "));
			else node.remove();
		}),
		editor.registerUpdateListener(() => {
			isInserting = false;
		}),
	);
}

interface MessageEditorProps {
	readonly emojis: readonly Emoji[];
	readonly emulateInput?: boolean;
	readonly id: EmbedBuilderField | SettingField;
	// What Discord renders in the field this is for: a message's content when not given
	readonly format?: MessageFormat;
	readonly max: number;
	readonly min: number;
	readonly placeholder: string;
	readonly placeholders: readonly MessagePlaceholder[];
	readonly required?: boolean;
	readonly roles: readonly Role[];
	setValue(value: string): void;
	readonly value: string;
}

interface EditorProps extends Pick<
	MessageEditorProps,
	"emojis" | "placeholder" | "placeholders" | "roles" | "setValue" | "value"
> {
	readonly field: FieldAttributes;
	readonly format: MessageFormat;
	readonly isSingleLine: boolean;
	readonly options: ProjectionOptions;
}

interface StaticMessageProps {
	readonly message: string;
	readonly options: ProjectionOptions;
	readonly placeholder: string;
}

interface FieldAttributes {
	readonly "aria-describedby": string | undefined;
	readonly "aria-invalid": true | undefined;
	readonly "aria-labelledby": string;
	readonly "aria-multiline": boolean;
	readonly "aria-required": true | undefined;
	readonly className: string;
	readonly "data-slot": string;
}
