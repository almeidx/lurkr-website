import { Label, Surface, toast } from "@heroui/react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
	type ComponentType,
	createContext,
	type FormEvent,
	type PropsWithChildren,
	type ReactNode,
	use,
	useState,
} from "react";
import { type GenericSchema, parse } from "valibot";
import { Toggle } from "@/components/form/toggle.tsx";
import { formValidationLogic, scrollToFirstError, useAppForm, useFormContext } from "@/lib/form.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { GuildSettings, SaveResult } from "@/modules/dashboard/api-types.ts";
import { guildSettingsQueryOptions, patchGuildSettings } from "@/modules/dashboard/api.ts";
import { DashboardPage } from "@/modules/dashboard/dashboard-page.tsx";
import { SaveButton } from "@/modules/dashboard/save-button.tsx";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

type SuccessfulSave = Extract<SaveResult, { ok: true }>;

const LastSaveContext = createContext<SuccessfulSave | null>(null);

/** The last successful save of the surrounding `SettingsForm`, if there was one. */
export function useLastSave(): SuccessfulSave | null {
	return use(LastSaveContext);
}

/**
 * A form over the settings of a guild. `values` maps the saved settings to the form's values, and `schema` (for the
 * guild's premium status) checks those values and turns them into the settings to save. After a save the form is reset
 * to the settings as saved.
 */
export function useSettingsForm<Values extends object>({ guildId, schema, values }: SettingsFormOptions<Values>) {
	const queryClient = useQueryClient();
	const { data } = useSuspenseQuery(guildSettingsQueryOptions(guildId));
	const [lastSave, setLastSave] = useState<SaveResult | null>(null);
	const settingsSchema = schema(data.guild.premium);

	const form = useAppForm({
		defaultValues: values(data.settings),
		onSubmit: async ({ formApi, value }) => {
			// A request that never reached the server fails like one the API refused
			const result = await patchGuildSettings({
				data: { guildId, settings: parse(settingsSchema, value) },
			}).catch((error: unknown): SaveResult => ({ error: extractErrorMessage(error, "Please try again."), ok: false }));
			setLastSave(result);

			if (!result.ok) {
				// A failed save keeps the edits, for the retry
				console.error("Failed to save settings", result.error);
				toast.danger("Failed to save settings", { description: result.error });
				return;
			}

			// The previews of the messages are rendered with the saved XP curve and role rewards. One still being asked for
			// may have been rendered with the ones this save replaced: its answer is not kept.
			void queryClient.cancelQueries({ queryKey: queryKeys.guildTemplates(guildId) });
			void queryClient.invalidateQueries({ queryKey: queryKeys.guildTemplates(guildId) });

			const saved = await queryClient.query({ ...guildSettingsQueryOptions(guildId), staleTime: 0 }).catch(() => null);
			if (saved) {
				formApi.reset(values(saved.settings));
			} else {
				// The saved settings couldn't be read back. The fields are left as they are, holding what was saved, and the
				// cached settings, which are older, are read again when next needed
				void queryClient.invalidateQueries({ queryKey: queryKeys.guildSettings(guildId) });
			}

			// Also derived from the settings: the overview's statuses and the leaderboard, which is keyed by the guild's id
			// or its vanity
			void queryClient.invalidateQueries({ queryKey: queryKeys.guildOverview(guildId) });
			void queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: settingsSchema },
	});

	return { form, guild: data.guild, lastSave, settings: data.settings };
}

interface SettingsFormOptions<Values> {
	readonly guildId: string;
	schema(premium: boolean): GenericSchema<NoInfer<Values>, Partial<GuildSettings>>;
	values(settings: GuildSettings): Values;
}

/** The page of a settings form, with its save button and, given `settingId`, the switch that turns the system on. */
export function SettingsForm({ children, description, form, lastSave, settingId, title }: SettingsFormProps) {
	return (
		<form.AppForm>
			<DashboardPage description={description} title={title}>
				<FormElement lastSave={lastSave} settingId={settingId}>
					{children}
				</FormElement>
			</DashboardPage>
		</form.AppForm>
	);
}

function FormElement({ children, lastSave, settingId }: Omit<SettingsFormProps, "description" | "form" | "title">) {
	const form = useFormContext();

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields. The browser's own checks
		// would cancel the submit before it runs.
		<form className="mb-12 flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
			<div className="flex flex-col gap-3 md:flex-row md:items-center">
				{settingId ? (
					<Surface className="flex w-fit items-center gap-4 rounded-2xl px-4 py-2">
						<Label htmlFor={settingId}>Turn this system on or off</Label>

						<form.Field name={settingId as never}>
							{(field) => (
								<Toggle
									checked={field.state.value === true}
									id={settingId}
									onChange={(checked) => field.handleChange(checked as never)}
								/>
							)}
						</form.Field>
					</Surface>
				) : null}

				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => <SaveButton pending={isSubmitting} success={lastSave?.ok ?? null} />}
				</form.Subscribe>
			</div>

			<LastSaveContext value={lastSave?.ok ? lastSave : null}>{children}</LastSaveContext>
		</form>
	);
}

interface SettingsFormProps {
	readonly children: ReactNode;
	readonly description?: string;
	readonly form: { readonly AppForm: ComponentType<PropsWithChildren> };
	readonly lastSave: SaveResult | null;
	/** A boolean field of the form: the setting that turns the system on or off. */
	readonly settingId?: string;
	readonly title: string;
}
