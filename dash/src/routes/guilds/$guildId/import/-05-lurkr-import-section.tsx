import { Description, Spinner } from "@heroui/react";
import { isHTTPError } from "ky";
import { useRef, useState } from "react";
import Done from "~icons/material-symbols/check";
import ErrorOutline from "~icons/material-symbols/error-outline";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import Upload from "~icons/material-symbols/upload";
import { Confirmation } from "@/components/Confirmation.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import { FileDropzone } from "@/components/FileDropzone.tsx";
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
	const [importState, setImportState] = useState<ImportState>({ status: "idle" });
	const inputRef = useRef<HTMLInputElement>(null);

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
				<FileDropzone className="p-6" onFileDrop={handleFileSelect} onPress={() => inputRef.current?.click()}>
					<span className="flex flex-col items-center gap-3">
						<Upload className="m-0 size-8 text-muted" />

						{file ? (
							<span className="text-center text-sm text-muted">
								Selected: <span className="font-medium text-foreground">{file.name}</span>
							</span>
						) : (
							<span className="text-center text-sm text-muted">
								Drag and drop your <span className="font-medium text-foreground">.json</span> file here, or click to
								browse
							</span>
						)}
					</span>
				</FileDropzone>

				<input
					accept="application/json,.json"
					className="hidden"
					onChange={handleInputChange}
					ref={inputRef}
					type="file"
				/>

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
					<Done className="text-success-soft-foreground" />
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
