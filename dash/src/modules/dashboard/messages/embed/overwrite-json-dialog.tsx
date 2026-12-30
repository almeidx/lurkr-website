import { Button, FieldError, Label, Modal, TextArea, TextField } from "@heroui/react";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { getDotPath, safeParse } from "valibot";
import type { Embed } from "@/modules/dashboard/api-types.ts";
import { embedSchema } from "@/modules/dashboard/messages/embed/embed-schema.ts";

const MAX_REPORTED_EMBED_ISSUES = 3;

export function OverwriteJsonDialog({ currentJson, onApply }: OverwriteJsonDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [opening, setOpening] = useState(0);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const descriptionId = useId();

	function handleOpen() {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		triggerRef.current?.focus();
		setOpening(opening + 1);
		setIsOpen(true);
	}

	return (
		<>
			<Button onPress={handleOpen} ref={triggerRef} size="sm" variant="tertiary">
				Overwrite JSON
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
				<Modal.Container placement="top">
					<Modal.Dialog aria-describedby={descriptionId} className="sm:max-w-xl">
						<Modal.Header>
							<Modal.Heading>Overwrite JSON</Modal.Heading>
							<p className="text-sm text-muted" id={descriptionId}>
								Enter the JSON you want to overwrite the embed with.
							</p>
						</Modal.Header>

						{/* Opened again while it fades out, the dialog is still mounted: it starts over from the embed as it is now */}
						<EmbedJsonForm
							currentJson={currentJson}
							isOpen={isOpen}
							key={opening}
							onApply={(embed) => {
								setIsOpen(false);
								onApply(embed);
							}}
						/>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

function EmbedJsonForm({ currentJson, isOpen, onApply }: EmbedJsonFormProps) {
	const [json, setJson] = useState(currentJson);
	const [error, setError] = useState<string | null>(null);
	const textAreaRef = useRef<HTMLTextAreaElement>(null);

	function handleChange(value: string) {
		setJson(value);
		setError(null);
	}

	function handleApply() {
		// The dialog can still be used while it fades out: Ctrl+Enter right after Escape would apply the cancelled JSON
		if (!isOpen) {
			return;
		}

		const result = parseEmbedFromJson(json);

		if (!result.ok) {
			setError(result.error);
			// Focus is on the Apply button: back on the field, its error is read out and the JSON can be fixed.
			textAreaRef.current?.focus();
			return;
		}

		onApply(result.embed);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
			event.preventDefault();
			handleApply();
		}
	}

	return (
		<>
			<Modal.Body className="pt-4">
				{/* oxlint-disable-next-line jsx-a11y/no-autofocus -- the modal was opened to edit this field */}
				<TextField autoFocus fullWidth isInvalid={error !== null} onChange={handleChange} value={json}>
					<Label>Embed JSON</Label>
					<TextArea
						className="font-mono"
						onKeyDown={handleKeyDown}
						ref={textAreaRef}
						rows={10}
						spellCheck={false}
						variant="secondary"
					/>
					<FieldError className="whitespace-pre-line">{error}</FieldError>
				</TextField>
			</Modal.Body>

			<Modal.Footer>
				<Button slot="close" variant="secondary">
					Cancel
				</Button>

				<Button onPress={handleApply} variant="primary">
					Apply
				</Button>
			</Modal.Footer>
		</>
	);
}

function parseEmbedFromJson(json: string): { embed: Embed; ok: true } | { error: string; ok: false } {
	let parsed: unknown;

	try {
		parsed = JSON.parse(json);
	} catch {
		return { error: "Invalid JSON", ok: false };
	}

	const result = safeParse(embedSchema, parsed);

	if (result.success) {
		return { embed: result.output, ok: true };
	}

	const reasons = result.issues.slice(0, MAX_REPORTED_EMBED_ISSUES).map((issue) => {
		const path = getDotPath(issue);
		return path ? `${path}: ${issue.message}` : issue.message;
	});
	const omitted = result.issues.length - reasons.length;

	if (omitted > 0) {
		reasons.push(`…and ${omitted} more`);
	}

	return { error: `Invalid embed:\n${reasons.join("\n")}`, ok: false };
}

interface OverwriteJsonDialogProps {
	/** The JSON of the embed as it is when the dialog opens, to edit. */
	currentJson(): string;
	onApply(embed: Embed): void;
}

interface EmbedJsonFormProps extends OverwriteJsonDialogProps {
	readonly isOpen: boolean;
}
