import { Button, Spinner } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { isHTTPError } from "ky";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ExternalLink } from "@/components/ExternalLink.tsx";
import { FileDownload } from "@/components/icons/mdi/file-download.tsx";
import { api } from "@/lib/api.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function DownloadLevelingData({ guildId, levelingSystemEnabled }: DownloadLevelingDataProps) {
	const [dataExport, setDataExport] = useState<DataExportResult | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		void (async () => {
			try {
				setDataExport(await api.get(`levels/${guildId}/export`).json<DataExportResult>());
			} catch (error) {
				if (!isHTTPError(error) || error.response.status !== 404) {
					console.error("Failed to fetch the leveling data export", error);
				}
			}
			setIsLoading(false);
		})();
	}, [guildId]);

	async function handleCreateExport() {
		if (!levelingSystemEnabled || isLoading) {
			return;
		}

		setIsLoading(true);

		try {
			setDataExport(await api.post(`levels/${guildId}/export`).json<DataExportResult>());
		} catch (error) {
			toast.error(extractErrorMessage(error, "Failed to create the export."));
		}

		setIsLoading(false);
	}

	if (levelingSystemEnabled && dataExport?.url) {
		return (
			<ExternalLink className={buttonVariants({ variant: "secondary" })} href={dataExport.url}>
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

interface DataExportResult {
	url: string;
}

interface DownloadLevelingDataProps {
	readonly guildId: Snowflake;
	readonly levelingSystemEnabled: boolean;
}
