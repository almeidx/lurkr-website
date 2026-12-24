import { Description, Spinner } from "@heroui/react";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { isHTTPError } from "ky";
import { useReducer, useRef } from "react";
import Done from "~icons/material-symbols/check";
import ErrorOutline from "~icons/material-symbols/error-outline";
import SystemUpdate from "~icons/material-symbols/mobile-arrow-down-outline";
import Upload from "~icons/material-symbols/upload";
import { FileDropzone } from "@/components/file-dropzone.tsx";
import { Label } from "@/components/form/label.tsx";
import { queryKeys } from "@/lib/query-keys.ts";
import { importLurkrBackup } from "@/modules/dashboard/import/api.ts";
import { ImportConfirmation } from "@/modules/dashboard/import/import-confirmation.tsx";
import { initialLurkrImportState, lurkrImportReducer } from "@/modules/dashboard/import/lurkr-import-state.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import { invalidateLeaderboards } from "@/modules/leaderboard/api.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export function LurkrImportSection({ guildId }: { guildId: Snowflake }) {
	const [state, dispatch] = useReducer(lurkrImportReducer, initialLurkrImportState);
	const inputRef = useRef<HTMLInputElement>(null);
	const queryClient = useQueryClient();
	const file = "file" in state ? state.file : null;
	const mutationKey = [...queryKeys.guild(guildId), "lurkr-import"];
	// An upload outlives the page: after leaving and coming back the state is new, but the upload can still be running
	const isUploading = useIsMutating({ mutationKey }) > 0 || state.status === "uploading";
	// Only the transport: the state of the flow is the reducer's
	const upload = useMutation({
		mutationFn: async (backup: File) => importLurkrBackup(guildId, backup),
		mutationKey,
		onError: (error) => dispatch({ message: uploadErrorMessage(error), type: "uploadFailed" }),
		onSuccess: ({ count }) => {
			dispatch({ count, type: "uploaded" });
			// The restored levels are on the guild's leaderboard, keyed by its id or its vanity
			void invalidateLeaderboards(queryClient);
		},
	});

	function handlePick(picked: File) {
		if (!isUploading) dispatch({ file: picked, type: "pick" });
	}

	function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
		const picked = event.target.files?.[0];
		if (picked) handlePick(picked);
		// The state holds the pick: the browser reports no change for a pick of the file the input still holds
		event.target.value = "";
	}

	function handleImport() {
		// The dialog can still be clicked while it fades out, so a double click on its button confirms twice. Asked of the
		// cache, which knows of the first before the next render
		if (!file || queryClient.isMutating({ mutationKey })) {
			return;
		}

		dispatch({ type: "submit" });
		upload.mutate(file);
	}

	return (
		<Section name="Import Lurkr leveling backup">
			<Label sub="Restore leveling data from a previous export">Upload your Lurkr export file</Label>

			<div className="mt-2 flex flex-col gap-4">
				<FileDropzone className="p-6" onFileDrop={handlePick} onPress={() => inputRef.current?.click()}>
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

				<ImportConfirmation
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
				/>
			</div>

			{state.status === "done" && (
				<div className="mt-4 flex items-center gap-2">
					<Done className="text-success-soft-foreground" />
					<p>Import completed successfully. {state.count.toLocaleString("en")} users were imported.</p>
				</div>
			)}

			{(state.status === "rejected" || state.status === "failed") && (
				<div className="mt-4 flex items-center gap-2">
					<ErrorOutline className="text-danger-soft-foreground" />
					<p>{state.message}</p>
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
