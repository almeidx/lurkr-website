import { Button, Spinner } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import FileDownload from "~icons/material-symbols/download";
import { ExternalLink } from "@/components/ExternalLink.tsx";
import { api } from "@/lib/api.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { LevelingExport } from "./-actions.ts";

export function DownloadLevelingData({ guildId, levelingExport, levelingSystemEnabled }: DownloadLevelingDataProps) {
	const router = useRouter();
	const [isLoading, setIsLoading] = useState(false);

	async function handleCreateExport() {
		if (!levelingSystemEnabled || isLoading) {
			return;
		}

		setIsLoading(true);

		try {
			await api.post(`levels/${guildId}/export`);
			await router.invalidate();
		} catch (error) {
			toast.error(extractErrorMessage(error, "Failed to create the export."));
		}

		setIsLoading(false);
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
