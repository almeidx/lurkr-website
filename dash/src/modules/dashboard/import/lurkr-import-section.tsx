import { Description, Spinner } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isHTTPError } from "ky";
import { useRef, useState } from "react";
import Done from "~icons/material-symbols/check";
import ErrorOutline from "~icons/material-symbols/error-outline";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import Upload from "~icons/material-symbols/upload";
import { Confirmation } from "@/components/confirmation.tsx";
import { FileDropzone } from "@/components/file-dropzone.tsx";
import { Label } from "@/components/form/label.tsx";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { ImportConfirmationMessage } from "@/modules/dashboard/import/begin-import-button.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export function LurkrImportSection({ guildId }: { guildId: Snowflake }) {
	const [file, setFile] = useState<File | null>(null);
	const [fileError, setFileError] = useState<string | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const queryClient = useQueryClient();
	const upload = useMutation({
		mutationFn: async (selectedFile: File) => {
			const body = new FormData();
			body.append("file", selectedFile);

			// The response only arrives once the whole import has run, which can outlast the default timeout.
			return api.post(`levels/${guildId}/import/lurkr`, { body, timeout: false }).json<{ count: number }>();
		},
		onSuccess: () => {
			setFile(null);
			// The browser reports no change for a pick of the file the input still holds
			if (inputRef.current) inputRef.current.value = "";
			// The restored levels are on the guild's leaderboard, keyed by its id or its vanity
			void queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
		},
	});

	function handleFileSelect(selectedFile: File | null) {
		// The running upload keeps its file, and its outcome is still to be shown
		if (upload.isPending) {
			return;
		}

		if (!selectedFile) {
			setFile(null);
			return;
		}

		// A new pick replaces the outcome of the last upload
		upload.reset();

		if (selectedFile.type !== "application/json") {
			setFileError("Please select a JSON file.");
			return;
		}

		setFile(selectedFile);
		setFileError(null);
	}

	function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
		const selectedFile = event.target.files?.[0] ?? null;
		handleFileSelect(selectedFile);
	}

	function handleImport() {
		if (!file) {
			setFileError("Please select a file first.");
			return;
		}

		setFileError(null);
		upload.mutate(file);
	}

	const isUploading = upload.isPending;
	const errorMessage = fileError ?? (upload.isError ? uploadErrorMessage(upload.error) : null);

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

			{upload.isSuccess && (
				<div className="mt-4 flex items-center gap-2">
					<Done className="text-success-soft-foreground" />
					<p>Import completed successfully. {upload.data.count.toLocaleString("en")} users were imported.</p>
				</div>
			)}

			{errorMessage !== null && (
				<div className="mt-4 flex items-center gap-2">
					<ErrorOutline className="text-danger-soft-foreground" />
					<p>{errorMessage}</p>
				</div>
			)}
		</Section>
	);
}

function uploadErrorMessage(error: Error) {
	if (!isHTTPError<{ message?: string }>(error)) {
		return "Failed to connect to the server. Please try again.";
	}

	if (error.response.status === 429) {
		return "Import is rate limited. Please try again later.";
	}

	const message = typeof error.data === "object" ? error.data.message : undefined;
	return message ?? "An error occurred during import.";
}
