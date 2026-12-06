import { inputVariants, textAreaVariants } from "@heroui/styles";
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
	$createLineBreakNode,
	$createParagraphNode,
	$createTextNode,
	$getNearestNodeFromDOMNode,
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
	INSERT_LINE_BREAK_COMMAND,
	INSERT_PARAGRAPH_COMMAND,
	KEY_ENTER_COMMAND,
	type LexicalEditor,
	LineBreakNode,
	mergeRegister,
	PASTE_COMMAND,
	TextNode,
} from "lexical";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Emoji, Role } from "@/lib/guild.ts";
import type { EmbedBuilderField, SettingField } from "@/lib/setting-field.ts";
import { type MessagePlaceholder, normalizeNewlines, parseMessage, tokenCode } from "@/utils/message-tokens.ts";
import { useMessageAutocomplete } from "./MessageAutocomplete.tsx";
import { MessageTokenNode } from "./MessageTokenNode.tsx";
import { MessageTokenContext, MessageTokenView } from "./MessageTokenView.tsx";

const EXTERNAL_VALUE_TAG = "external-value";

// How close to the limit the counter appears, as a share of the limit
const COUNTER_THRESHOLD = 0.1;

const numberFormat = new Intl.NumberFormat("en");

export function MessageEditor({
	emojis,
	emulateInput = false,
	id,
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

	const placeholderNames = useMemo(() => new Set(placeholders.map((placeholder) => placeholder.name)), [placeholders]);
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

	const field = {
		"aria-describedby": clsx(showError && errorId, showCounter && counterId) || undefined,
		"aria-invalid": isInvalid || undefined,
		"aria-labelledby": `${id}-label`,
		"aria-multiline": !emulateInput,
		"aria-required": required || undefined,
		className: emulateInput
			? inputVariants({
					className: "block h-[calc(1lh+1rem+2px)] w-0 min-w-full overflow-hidden whitespace-pre!",
					variant: "secondary",
				})
			: textAreaVariants({
					className:
						"block max-h-256 min-h-[calc(4lh+1rem+2px)] w-0 min-w-full overflow-y-auto wrap-anywhere whitespace-pre-wrap",
					variant: "secondary",
				}),
		"data-invalid": isInvalid || undefined,
	};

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

			<MessageTokenContext value={{ placeholders, roles }}>
				{hydrated ? (
					<LexicalComposer
						initialConfig={{
							editorState: () => {
								$setMessage(value, placeholderNames);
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
							isSingleLine={emulateInput}
							placeholder={placeholder}
							placeholderNames={placeholderNames}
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
						<StaticMessage
							message={normalizeNewlines(value)}
							placeholder={placeholder}
							placeholderNames={placeholderNames}
						/>
					</div>
				)}
			</MessageTokenContext>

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

function StaticMessage({ message, placeholder, placeholderNames }: StaticMessageProps) {
	return (
		<p dir="auto">
			{message ? (
				parseMessage(message, placeholderNames).map((segment, index) =>
					segment.type === "text" ? (
						segment.text
					) : (
						// oxlint-disable-next-line react/no-array-index-key -- the segments are never reordered
						<span key={index}>
							<MessageTokenView token={segment} />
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
	isSingleLine,
	placeholder,
	placeholderNames,
	placeholders,
	roles,
	setValue,
	value,
}: EditorProps) {
	const [editor] = useLexicalComposerContext();
	const { activeId, listId, menu } = useMessageAutocomplete({ emojis, placeholders, roles });
	// What the editor holds: the value it was last given, or the one it last reported
	const held = useRef(value);

	useLayoutEffect(() => {
		if (value === held.current) return;

		held.current = value;
		editor.update(() => {
			$addUpdateTag(EXTERNAL_VALUE_TAG);
			const paragraph = $setMessage(value, placeholderNames);

			// Selecting inside an editor that is not focused would move the focus into it
			if (editor.getRootElement()?.contains(document.activeElement)) {
				paragraph.selectEnd();
			} else {
				$setSelection(null);
			}
		});
	}, [editor, value, placeholderNames]);

	useEffect(
		() =>
			editor.registerUpdateListener(({ dirtyElements, dirtyLeaves, editorState, tags }) => {
				if (tags.has(EXTERNAL_VALUE_TAG) || (dirtyElements.size === 0 && dirtyLeaves.size === 0)) return;

				const next = editorState.read(() =>
					$getRoot()
						.getChildren()
						.map((child) => child.getTextContent())
						.join("\n"),
				);

				if (next !== normalizeNewlines(held.current)) {
					held.current = next;
					setValue(next);
				}
			}),
		[editor, setValue],
	);

	useEffect(() => registerTokens(editor, placeholderNames), [editor, placeholderNames]);
	useEffect(() => registerPlainTextClipboard(editor), [editor]);
	useEffect(() => (isSingleLine ? registerSingleLine(editor) : undefined), [editor, isSingleLine]);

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
							<div className="pointer-events-none absolute inset-x-0 top-0 truncate border border-transparent px-3 py-2 text-base text-field-placeholder select-none sm:text-sm">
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

function $setMessage(message: string, placeholderNames: ReadonlySet<string>) {
	const paragraph = $createParagraphNode();

	for (const segment of parseMessage(normalizeNewlines(message), placeholderNames)) {
		if (segment.type !== "text") {
			paragraph.append(new MessageTokenNode(segment));
			continue;
		}

		for (const [index, line] of segment.text.split("\n").entries()) {
			if (index > 0) paragraph.append($createLineBreakNode());
			if (line) paragraph.append($createTextNode(line));
		}
	}

	$getRoot().clear().append(paragraph);
	return paragraph;
}

function registerTokens(editor: LexicalEditor, placeholderNames: ReadonlySet<string>) {
	return mergeRegister(
		// A complete code becomes its token as soon as the text has one, however it got there: typed, pasted or dropped
		editor.registerNodeTransform(TextNode, (node) => $tokenize(node, placeholderNames)),
		// A token is not editable, so the browser does not place the caret for a press on one
		editor.registerCommand(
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
		),
	);
}

function $tokenize(node: TextNode, placeholderNames: ReadonlySet<string>) {
	// Replacing the text an input method is composing would end the composition
	if (!node.isSimpleText() || node.isComposing()) return;

	const segments = parseMessage(node.getTextContent(), placeholderNames);
	if (segments.every((segment) => segment.type === "text")) return;

	const offsets: number[] = [];
	let offset = 0;

	for (const segment of segments.slice(0, -1)) {
		offset += segment.type === "text" ? segment.text.length : tokenCode(segment).length;
		offsets.push(offset);
	}

	const parts = node.splitText(...offsets);

	for (const [index, segment] of segments.entries()) {
		if (segment.type !== "text") parts[index]?.replace(new MessageTokenNode(segment));
	}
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

function registerSingleLine(editor: LexicalEditor) {
	// A transform cannot tell a line break that was pasted or dropped from one that was already in the value, which
	// stays: only the commands that insert text from outside set this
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
			if (isInserting) node.replace($createTextNode(" "));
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
	readonly isSingleLine: boolean;
	readonly placeholderNames: ReadonlySet<string>;
}

interface StaticMessageProps {
	readonly message: string;
	readonly placeholder: string;
	readonly placeholderNames: ReadonlySet<string>;
}

interface FieldAttributes {
	readonly "aria-describedby": string | undefined;
	readonly "aria-invalid": true | undefined;
	readonly "aria-labelledby": string;
	readonly "aria-multiline": boolean;
	readonly "aria-required": true | undefined;
	readonly className: string;
	readonly "data-invalid": true | undefined;
}
