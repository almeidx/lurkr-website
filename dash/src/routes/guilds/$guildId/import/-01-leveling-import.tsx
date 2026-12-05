import { typographyVariants } from "@heroui/styles";
import { type FormEvent, startTransition, useActionState, useEffect, useRef, useState } from "react";
import { requestFormReset } from "react-dom";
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
	const [formState, startImport] = useActionState(async (_state: unknown, { form, values }: Submission) => {
		const result = await importBotData({ data: { guildId, values } });
		if (!("error" in result)) {
			// A failed import keeps the choices instead, for the retry
			startTransition(() => requestFormReset(form));
		}

		return result;
	}, null);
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

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		// Not `<form action>`, which React resets after a failed import too
		event.preventDefault();
		const form = event.currentTarget;
		const values = formValues(new FormData(form));
		startTransition(() => startImport({ form, values }));
	}

	return (
		<form className="flex flex-col gap-4" onSubmit={handleSubmit}>
			{/* A disabled default button stops Enter in a field from submitting the form: an import only starts from its
			confirmation dialog, and before hydration the browser would otherwise submit the choices in the URL */}
			<button disabled hidden type="submit">
				Import
			</button>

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
						<h3 className={typographyVariants({ type: "h5" }).base()}>Import Status</h3>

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

interface Submission {
	readonly form: HTMLFormElement;
	readonly values: Record<string, string>;
}
