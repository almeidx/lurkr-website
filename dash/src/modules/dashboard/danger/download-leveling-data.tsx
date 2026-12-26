import { Button, Spinner, toast } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import FileDownload from "~icons/material-symbols/download";
import { ExternalLink } from "@/components/external-link.tsx";
import type { OptionalResource } from "@/modules/dashboard/api.ts";
import type { LevelingExport } from "@/modules/dashboard/danger/api-types.ts";
import { createLevelingExport, levelingExportQueryOptions } from "@/modules/dashboard/danger/api.ts";
import { type LevelingExportState, levelingExportState } from "@/modules/dashboard/danger/leveling-export-state.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export function DownloadLevelingData({ guildId, levelingExport, levelingSystemEnabled }: DownloadLevelingDataProps) {
	const queryClient = useQueryClient();
	const createExport = useMutation({
		mutationFn: async () => createLevelingExport(guildId),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to create the export.")),
		// Pending until the export's link has loaded
		onSuccess: async () => queryClient.invalidateQueries({ queryKey: levelingExportQueryOptions(guildId).queryKey }),
	});
	const state = levelingExportState(levelingSystemEnabled, levelingExport, createExport.isPending);

	if (state.status === "ready") {
		return (
			<ExternalLink className={buttonVariants({ variant: "secondary" })} href={state.url}>
				Download export
				<FileDownload />
			</ExternalLink>
		);
	}

	return (
		<>
			<Button
				isDisabled={state.status === "disabled"}
				isPending={state.status === "creating"}
				onPress={() => createExport.mutate()}
				variant="secondary"
			>
				<CreateExportLabel status={state.status} />
			</Button>

			{state.status === "unreadable" && (
				<p className="text-sm text-muted">
					We could not check for an earlier export. Refresh the page to try again, or create a new one.
				</p>
			)}
		</>
	);
}

function CreateExportLabel({ status }: { readonly status: Exclude<LevelingExportState["status"], "ready"> }) {
	switch (status) {
		case "disabled":
			return "Leveling system is disabled";

		case "creating":
			return (
				<>
					<Spinner color="current" size="sm" />
					Loading…
				</>
			);

		case "none":
		case "unreadable":
			return (
				<>
					Create export
					<FileDownload />
				</>
			);
	}
}

interface DownloadLevelingDataProps {
	readonly guildId: Snowflake;
	readonly levelingExport: OptionalResource<LevelingExport>;
	readonly levelingSystemEnabled: boolean;
}
