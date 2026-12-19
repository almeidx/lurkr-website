import { Button, Spinner, toast } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import FileDownload from "~icons/gravity-ui/arrow-down-to-line";
import { ExternalLink } from "@/components/external-link.tsx";
import type { LevelingExport } from "@/modules/dashboard/danger/api-types.ts";
import { createLevelingExport, levelingExportQueryOptions } from "@/modules/dashboard/danger/api.ts";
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
