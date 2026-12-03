import { Description, Spinner } from "@heroui/react";
import { isHTTPError } from "ky";
import { type DragEvent, useRef, useState } from "react";
import { Confirmation } from "@/components/Confirmation.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { Done } from "@/components/icons/mdi/done.tsx";
import { ErrorOutline } from "@/components/icons/mdi/error-outline.tsx";
import { SystemUpdate } from "@/components/icons/mdi/system-update.tsx";
import { Upload } from "@/components/icons/mdi/upload.tsx";
import { api } from "@/lib/api.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { ImportConfirmationMessage } from "./-begin-import-button.tsx";

type ImportState =
	| { status: "idle" }
	| { status: "uploading" }
	| { status: "success"; count: number }
	| { status: "error"; message: string };

export function LurkrImportSection({ guildId }: { guildId: Snowflake }) {
	const [file, setFile] = useState<File | null>(null);
	const isDragging = useRef(false);
	const [importState, setImportState] = useState<ImportState>({ status: "idle" });
	const inputRef = useRef<HTMLInputElement>(null);
	const dropzoneRef = useRef<HTMLDivElement>(null);

	function handleFileSelect(selectedFile: File | null) {
		if (!selectedFile) {
			setFile(null);
			return;
		}

		if (selectedFile.type !== "application/json") {
			setImportState({ message: "Please select a JSON file.", status: "error" });
			return;
		}

		setFile(selectedFile);
		setImportState({ status: "idle" });
	}

	function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
		const selectedFile = event.target.files?.[0] ?? null;
		handleFileSelect(selectedFile);
	}

	function setDragActive(active: boolean) {
		isDragging.current = active;
		if (!dropzoneRef.current) return;
		dropzoneRef.current.classList.toggle("border-accent", active);
		dropzoneRef.current.classList.toggle("bg-accent-soft", active);
		dropzoneRef.current.classList.toggle("border-field-border", !active);
		dropzoneRef.current.classList.toggle("hover:border-field-border-hover", !active);
	}

	function handleDragOver(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		if (!isDragging.current) setDragActive(true);
	}

	function handleDragLeave(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		setDragActive(false);
	}

	function handleDrop(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		setDragActive(false);
		const droppedFile = event.dataTransfer.files[0] ?? null;
		handleFileSelect(droppedFile);
	}

	function handleClick() {
		inputRef.current?.click();
	}

	async function handleImport() {
		if (!file) {
			setImportState({ message: "Please select a file first.", status: "error" });
			return;
		}

		setImportState({ status: "uploading" });

		const body = new FormData();
		body.append("file", file);

		try {
			// The response only arrives once the whole import has run, which can outlast the default timeout.
			const { count } = await api
				.post(`levels/${guildId}/import/lurkr`, { body, timeout: false })
				.json<{ count: number }>();
			setImportState({ count, status: "success" });
			setFile(null);
		} catch (error) {
			if (!isHTTPError<{ message?: string }>(error)) {
				setImportState({ message: "Failed to connect to the server. Please try again.", status: "error" });
			} else if (error.response.status === 429) {
				setImportState({ message: "Import is rate limited. Please try again later.", status: "error" });
			} else {
				const message = typeof error.data === "object" ? error.data.message : undefined;
				setImportState({ message: message ?? "An error occurred during import.", status: "error" });
			}
		}
	}

	const isUploading = importState.status === "uploading";

	return (
		<Section name="Import Lurkr leveling backup" tooltip="Import your own Lurkr leveling data backup">
			<Label sub="Restore leveling data from a previous export">Upload your Lurkr export file</Label>

			<div className="mt-2 flex flex-col gap-4">
				<div
					className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-field-border p-6 transition-colors hover:border-field-border-hover"
					onClick={handleClick}
					onDragLeave={handleDragLeave}
					onDragOver={handleDragOver}
					onDrop={handleDrop}
					onKeyDown={(event) => {
						if (event.key === "Enter" || event.key === " ") {
							handleClick();
						}
					}}
					ref={dropzoneRef}
					// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- drag-and-drop dropzone; a button element cannot host drop handlers
					role="button"
					tabIndex={0}
				>
					<Upload className="size-8 text-muted" />

					{file ? (
						<p className="text-center text-sm text-muted">
							Selected: <span className="font-medium text-foreground">{file.name}</span>
						</p>
					) : (
						<p className="text-center text-sm text-muted">
							Drag and drop your <span className="font-medium text-foreground">.json</span> file here, or click to
							browse
						</p>
					)}

					<input
						accept="application/json,.json"
						className="hidden"
						onChange={handleInputChange}
						ref={inputRef}
						type="file"
					/>
				</div>

				<Description>Export your Lurkr leveling data from the Danger Zone tab in the dashboard.</Description>

				<Confirmation
					buttonText={
						isUploading ? (
							<>
								<Spinner color="current" size="sm" />
								Importing…
							</>
						) : (
							<>
								Import
								<SystemUpdate />
							</>
						)
					}
					disabled={!file || isUploading}
					onConfirm={handleImport}
					variant="primary"
				>
					<ImportConfirmationMessage />
				</Confirmation>
			</div>

			{importState.status === "success" && (
				<div className="mt-4 flex items-center gap-2">
					<Done className="text-success" />
					<p>Import completed successfully. {importState.count.toLocaleString("en")} users were imported.</p>
				</div>
			)}

			{importState.status === "error" && (
				<div className="mt-4 flex items-center gap-2">
					<ErrorOutline className="text-danger-soft-foreground" />
					<p>{importState.message}</p>
				</div>
			)}
		</Section>
	);
}
