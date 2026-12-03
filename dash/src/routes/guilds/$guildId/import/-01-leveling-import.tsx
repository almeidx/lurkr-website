import { Typography } from "@heroui/react";
import { useActionState, useEffect, useRef, useState } from "react";
import { Label } from "@/components/dashboard/Label.tsx";
import { Section } from "@/components/dashboard/Section.tsx";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { formValues } from "@/utils/form-values.ts";
import { Time } from "@/utils/time.ts";
import { BotSelector } from "./-02-bot-selector.tsx";
import { IncludeRoleRewards } from "./-03-include-role-rewards.tsx";
import { ImportMinLevel } from "./-04-import-min-level.tsx";
import { fetchImportStatus, type GetImportStatusResponse, importBotData, StartImportError } from "./-actions.ts";
import { BeginImportButton } from "./-begin-import-button.tsx";
import { ImportStatus, ImportStatusTitle } from "./-import-status.tsx";

export function ImportForm({ guildId, data }: { guildId: Snowflake; data: GetImportStatusResponse | null }) {
	const [importStatusState, setImportStatusState] = useState<GetImportStatusResponse | null>(null);
	const [formState, formAction] = useActionState(
		async (_state: unknown, form: FormData) => importBotData({ data: { guildId, values: formValues(form) } }),
		null,
	);
	const intervalRef = useRef<NodeJS.Timeout>(null);

	const importStatus = importStatusState ?? data;
	const importStatusCreatedAt = importStatus ? new Date(importStatus.createdAt) : null;
	const importStatusCompletedAt = importStatus?.completedAt ? new Date(importStatus.completedAt) : null;

	const lastImportIsWithinHour = !!data && dateIsYoungerThanHours(new Date(data.createdAt), 1);
	const importOngoing = importStatusState?.completedAt === null;
	const isRateLimited = !!formState && "error" in formState && formState?.error === StartImportError.RateLimited;

	useEffect(() => {
		async function updateData() {
			const data = await fetchImportStatus(guildId);
			setImportStatusState(data);
		}

		function startInterval() {
			stopInterval();

			intervalRef.current = setInterval(updateData, 5 * Time.Seconds);
		}

		function stopInterval() {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		}

		function handleVisibilityChange() {
			if (document.hidden) {
				stopInterval();
			} else {
				startInterval();
			}
		}

		document.addEventListener("visibilitychange", handleVisibilityChange);

		startInterval();

		return () => {
			stopInterval();
			document.removeEventListener("visibilitychange", handleVisibilityChange);
		};
	}, [guildId]);

	return (
		<form action={formAction} className="flex flex-col gap-4">
			<Section
				docsPath="/guides/importing-levels-from-other-bots"
				name="Import your servers leveling data from a different bot"
				tooltip="Import leveling data from other bots"
			>
				<Label sub="Limited to 1 use per hour">Lets get the import started…</Label>

				<div className="mt-2 flex flex-col flex-wrap gap-4">
					<BotSelector />

					<IncludeRoleRewards />

					<ImportMinLevel />
				</div>

				<BeginImportButton importOngoing={importOngoing} isRateLimited={isRateLimited || lastImportIsWithinHour} />
			</Section>

			{!isRateLimited && (formState !== null || importStatus) ? (
				<Section>
					<div className="flex flex-wrap items-center gap-4">
						<Typography render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>} type="h5">
							Import Status
						</Typography>

						{importStatus && importStatusCreatedAt && (
							<ImportStatusTitle completedAt={importStatusCompletedAt} createdAt={importStatusCreatedAt} />
						)}
					</div>

					<ImportStatus formState={formState} importStatus={importStatus} />
				</Section>
			) : null}
		</form>
	);
}

function dateIsYoungerThanHours(date: Date, hours: number) {
	return Date.now() - date.getTime() < hours * Time.Hours;
}
