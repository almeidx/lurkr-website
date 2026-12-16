import { typographyVariants } from "@heroui/styles";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Label } from "@/components/form/label.tsx";
import { formValidationLogic, scrollToFirstError, useAppForm } from "@/lib/form.ts";
import { importBotData, importStatusQueryOptions, StartImportError } from "@/modules/dashboard/import/api.ts";
import { BeginImportButton } from "@/modules/dashboard/import/begin-import-button.tsx";
import { BotSelector } from "@/modules/dashboard/import/bot-selector.tsx";
import { ImportMinLevel } from "@/modules/dashboard/import/import-min-level.tsx";
import { ImportStatus, ImportStatusTitle } from "@/modules/dashboard/import/import-status.tsx";
import { IncludeRoleRewards } from "@/modules/dashboard/import/include-role-rewards.tsx";
import { IMPORT_DEFAULT_VALUES, importBotDataSchema, type ImportValues } from "@/modules/dashboard/import/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { Time } from "@/utils/time.ts";

export function ImportForm({ guildId }: { guildId: Snowflake }) {
	const queryClient = useQueryClient();
	const startImport = useMutation({
		mutationFn: async (values: ImportValues) => importBotData({ data: { guildId, values } }),
		onSuccess: async (result) => {
			if (!("error" in result)) {
				// Shows the new import, and polls it until it completes
				await queryClient.invalidateQueries({ queryKey: importStatusQueryOptions(guildId).queryKey });
			}
		},
	});
	const form = useAppForm({
		defaultValues: IMPORT_DEFAULT_VALUES,
		onSubmit: ({ formApi, value }) => {
			startImport.mutate(value, {
				onSuccess: (result) => {
					// A failed import keeps the choices instead, for the retry
					if (!("error" in result)) {
						formApi.reset();
					}
				},
			});
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: importBotDataSchema },
	});

	const startResult = startImport.data;
	const isRateLimited = !!startResult && "error" in startResult && startResult.error === StartImportError.RateLimited;
	const startFailed = startImport.isError || (!!startResult && "error" in startResult);
	const started = startImport.isSuccess && !startFailed;
	// `dataUpdatedAt` dates the status, and is the same on the server and in the browser
	const { data: importStatus, dataUpdatedAt } = useSuspenseQuery({
		...importStatusQueryOptions(guildId),
		// A status that could not be read is `null` too: an import started here is polled until it shows up
		refetchInterval: (query) =>
			query.state.data?.completedAt === null || (started && !query.state.data) ? 5 * Time.Seconds : false,
	});

	const importStatusCreatedAt = importStatus ? new Date(importStatus.createdAt) : null;
	const importStatusCompletedAt = importStatus?.completedAt ? new Date(importStatus.completedAt) : null;
	const lastImportIsWithinHour =
		!!importStatusCreatedAt && dataUpdatedAt - importStatusCreatedAt.getTime() < Time.Hours;
	const importOngoing = importStatus?.completedAt === null;

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields
		<form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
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
					<form.Field name="bot">{(field) => <BotSelector field={field} />}</form.Field>

					<form.Field name="withRoleRewards">{(field) => <IncludeRoleRewards field={field} />}</form.Field>

					<form.Field name="minLevel">{(field) => <ImportMinLevel field={field} />}</form.Field>
				</div>

				<BeginImportButton importOngoing={importOngoing} isRateLimited={isRateLimited || lastImportIsWithinHour} />
			</Section>

			{!isRateLimited && (startImport.isSuccess || startImport.isError || importStatus) ? (
				<Section>
					<div className="flex flex-wrap items-center gap-4">
						<h3 className={typographyVariants({ type: "h5" }).base()}>Import Status</h3>

						{importStatusCreatedAt && (
							<ImportStatusTitle completedAt={importStatusCompletedAt} createdAt={importStatusCreatedAt} />
						)}
					</div>

					<ImportStatus importStatus={importStatus} started={startImport.isSuccess} startFailed={startFailed} />
				</Section>
			) : null}
		</form>
	);
}
