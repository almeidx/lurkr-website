import { Button, Spinner, toast } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import FileDownload from "~icons/material-symbols/download";
import { ExternalLink } from "@/components/external-link.tsx";
import { api } from "@/lib/api.ts";
import { type LevelingExport, levelingExportQueryOptions } from "@/modules/dashboard/danger/api.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function DownloadLevelingData({ guildId, levelingExport, levelingSystemEnabled }: DownloadLevelingDataProps) {
	const queryClient = useQueryClient();
	const createExport = useMutation({
		mutationFn: async () => api.post(`levels/${guildId}/export`),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to create the export.")),
		// Pending until the export's link has loaded
		onSuccess: async () => queryClient.invalidateQueries({ queryKey: levelingExportQueryOptions(guildId).queryKey }),
	});
	const isLoading = createExport.isPending;

	function handleCreateExport() {
		if (!levelingSystemEnabled || isLoading) {
			return;
		}

		createExport.mutate();
	}

	if (levelingSystemEnabled && levelingExport) {
		return (
			<ExternalLink className={buttonVariants({ variant: "secondary" })} href={levelingExport.url}>
				Download export
				<FileDownload />
			</ExternalLink>
		);
	}

	return (
		<Button
			isDisabled={!levelingSystemEnabled}
			isPending={levelingSystemEnabled && isLoading}
			onPress={handleCreateExport}
			variant="secondary"
		>
			{levelingSystemEnabled ? (
				isLoading ? (
					<>
						<Spinner color="current" size="sm" />
						Loading…
					</>
				) : (
					<>
						Create export
						<FileDownload />
					</>
				)
			) : (
				"Leveling system is disabled"
			)}
		</Button>
	);
}

interface DownloadLevelingDataProps {
	readonly guildId: Snowflake;
	readonly levelingExport: LevelingExport | null;
	readonly levelingSystemEnabled: boolean;
}
