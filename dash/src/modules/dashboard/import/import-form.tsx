import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Label } from "@/components/form/label.tsx";
import { ToggleField } from "@/components/form/toggle-field.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import { importStatusQueryOptions, startBotImport } from "@/modules/dashboard/import/api.ts";
import { BeginImportButton } from "@/modules/dashboard/import/begin-import-button.tsx";
import { botImportState, importBlock } from "@/modules/dashboard/import/bot-import-state.ts";
import { BotSelector } from "@/modules/dashboard/import/bot-selector.tsx";
import { ImportMinLevel } from "@/modules/dashboard/import/import-min-level.tsx";
import { ImportStatus } from "@/modules/dashboard/import/import-status.tsx";
import { IMPORT_DEFAULT_VALUES, importBotDataSchema, type ImportValues } from "@/modules/dashboard/import/schema.ts";
import { Section } from "@/modules/dashboard/section.tsx";
import type { Snowflake } from "@/utils/snowflake.ts";

export function ImportForm({ guildId }: { guildId: Snowflake }) {
	const queryClient = useQueryClient();
	const startImport = useMutation({
		mutationFn: async (values: ImportValues) => startBotImport(guildId, values),
		onSuccess: async (outcome) => {
			if (outcome === "started") {
				const { queryKey } = importStatusQueryOptions(guildId);

				// What is known is the import before this one. Kept, it would allow another start if the new one can't be read
				await queryClient.cancelQueries({ queryKey });
				queryClient.setQueryData(queryKey, "unreadable");
				// Shows the new import, and polls it until it completes
				await queryClient.invalidateQueries({ queryKey });
			}
		},
	});
	const start = startImport.isPending ? "pending" : startImport.isError ? "failed" : (startImport.data ?? null);
	// `dataUpdatedAt` dates the status, and is the same on the server and in the browser
	const { data: latestImport, dataUpdatedAt } = useSuspenseQuery(importStatusQueryOptions(guildId, start));
	const importState = botImportState(start, latestImport, dataUpdatedAt);
	const form = useAppForm({
		defaultValues: IMPORT_DEFAULT_VALUES,
		onSubmit: ({ formApi, value }) => {
			// The confirmation dialog can still be open when the import it would repeat shows up
			if (importBlock(importState)) {
				return;
			}

			startImport.mutate(value, {
				onSuccess: (outcome) => {
					// A failed import keeps the choices instead, for the retry
					if (outcome === "started") {
						formApi.reset();
					}
				},
			});
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: importBotDataSchema },
	});

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields
		<form className="flex flex-col gap-4" noValidate onSubmit={submitHandler(form)}>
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

					<form.Field name="withRoleRewards">
						{(field) => <ToggleField field={field}>Include role rewards:</ToggleField>}
					</form.Field>

					<form.Field name="minLevel">{(field) => <ImportMinLevel field={field} />}</form.Field>
				</div>

				<BeginImportButton state={importState} />
			</Section>

			<ImportStatus state={importState} />
		</form>
	);
}
