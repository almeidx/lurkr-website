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
import {
	type ComponentProps,
	useEffect,
	useEffectEvent,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import { MESSAGE_FORMATS, type MessageFormat } from "@/utils/message-format.ts";
import { type MessagePlaceholder, type MessageToken, normalizeNewlines } from "@/utils/message-tokens.ts";
import { loadEmojiData } from "./emoji-data.ts";
import { markdownCss, type ProjectionOptions, styledPieces } from "./markdown-css.ts";
import { registerMarkdownShortcuts } from "./markdown-shortcuts.ts";
import { useMessageAutocomplete } from "./MessageAutocomplete.tsx";
import { MessageTokenNode } from "./MessageTokenNode.tsx";
import { MessageTokenContext, MessageTokenView } from "./MessageTokenView.tsx";
import { MessageToolbar } from "./MessageToolbar.tsx";
import { $insertContent, $setMessage, MERGE_DELAY, registerProjection } from "./projection.ts";

const COUNTER_THRESHOLD = 0.1;
const NONE: readonly never[] = [];

const numberFormat = new Intl.NumberFormat("en");

export function MessageEditor({
	emojis = NONE,
	id,
	format = MESSAGE_FORMATS.content,
	max,
	min,
	name,
	placeholder,
	placeholders,
	required = false,
	roles = NONE,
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

	const group = inputGroupVariants({ fullWidth: true, variant: "secondary" });
	const describedBy = clsx(showError && errorId, showCounter && counterId);
	const field = {
		"aria-describedby": describedBy || undefined,
		"aria-invalid": isInvalid || undefined,
		"aria-labelledby": `${id}-label`,
		"aria-multiline": format.multiline,
		"aria-required": required || undefined,
		className: group.input({
			className: format.multiline
				? "block max-h-256 min-h-[calc(2lh+1rem)] w-0 min-w-full overflow-y-auto wrap-anywhere whitespace-pre-wrap"
				: "block h-[calc(1lh+1rem)] w-0 min-w-full overflow-hidden whitespace-pre!",
		}),
		"data-slot": "input-group-input",
	};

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
		<div className="relative w-full max-w-3xl" ref={wrapperRef}>
			{/* What the form validates and, given a name, submits, and what the label points to */}
			<textarea
				aria-hidden
				autoComplete="off"
				className="sr-only"
				id={id}
				name={name}
				onChange={() => {}}
				onFocus={() => editorRef.current?.focus()}
				onInvalid={(event) => {
					// The browser's bubble would point at this hidden element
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
				className={group.base({ className: format.multiline ? "flex-col items-stretch" : "flex-wrap" })}
				data-invalid={isInvalid || undefined}
				onClick={(event) => {
					if (event.target === event.currentTarget) editorRef.current?.focus();
				}}
				onFocus={format.emojis ? loadEmojiData : undefined}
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
	// A line break that was already in the value stays: the transform also runs on those next to what a paste or a
	// drop changes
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
			if (!isInserting || editor.getEditorState().read(() => $getNodeByKey(node.getKey()))) return;

			if (spaced) node.replace($createTextNode(" "));
			else node.remove();
		}),
		editor.registerUpdateListener(() => {
			isInserting = false;
		}),
	);
}

interface MessageEditorProps {
	readonly emojis?: readonly Emoji[];
	readonly id: string;
	readonly format?: MessageFormat;
	readonly max: number;
	readonly min: number;
	readonly name?: SettingField;
	readonly placeholder: string;
	readonly placeholders: readonly MessagePlaceholder[];
	readonly required?: boolean;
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
