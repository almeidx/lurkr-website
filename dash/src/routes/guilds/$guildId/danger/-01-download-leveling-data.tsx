import { useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import { toast } from "sonner";
import FileDownload from "~icons/material-symbols/download";
import { ExternalLink } from "@/components/ExternalLink.tsx";
import { LoadingSpinner } from "@/components/LoadingSpinner.tsx";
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
			<ExternalLink
				className="text-shadow-regular flex w-fit items-center gap-2 rounded-lg bg-light-gray px-2 py-1 text-lg font-semibold md:text-xl"
				href={levelingExport.url}
			>
				Download export
				<FileDownload className="drop-shadow-regular" />
			</ExternalLink>
		);
	}

	return (
		<button
			className={clsx(
				"text-shadow-regular flex w-fit items-center gap-2 rounded-lg bg-light-gray px-2 py-1 text-lg font-semibold md:text-xl",
				(!levelingSystemEnabled || isLoading) && "pointer-events-none opacity-50",
			)}
			disabled={!levelingSystemEnabled || isLoading}
			onClick={handleCreateExport}
			type="button"
		>
			{levelingSystemEnabled ? (
				isLoading ? (
					<>
						Loading…
						<LoadingSpinner />
					</>
				) : (
					<>
						Create export
						<FileDownload className="drop-shadow-regular" />
					</>
				)
			) : (
				"Leveling system is disabled"
			)}
		</button>
	);
}

interface DownloadLevelingDataProps {
	readonly guildId: Snowflake;
	readonly levelingExport: LevelingExport | null;
	readonly levelingSystemEnabled: boolean;
}
