import { Label, Surface, toast } from "@heroui/react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { type ComponentType, type FormEvent, type PropsWithChildren, type ReactNode, useState } from "react";
import { type GenericSchema, parse } from "valibot";
import { Toggle } from "@/components/form/toggle.tsx";
import { formValidationLogic, scrollToFirstError, useAppForm, useFormContext } from "@/lib/form.ts";
import type { Guild, GuildSettings } from "@/modules/dashboard/api-types.ts";
import {
	guildSettingsQueryOptions,
	invalidateGuildSettings,
	patchGuildSettings,
	type SaveResult,
} from "@/modules/dashboard/api.ts";
import { DashboardPage, PAGE_BODY_CLASS_NAME } from "@/modules/dashboard/dashboard-page.tsx";
import { SaveButton } from "@/modules/dashboard/save-button.tsx";
import type { DashboardSectionId } from "@/modules/dashboard/sections.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

/**
 * A form over the settings of a guild. `values` maps the saved settings to the form's values, and `schema` (for the
 * guild's premium status) checks those values and turns them into the settings to save. After a save the form is reset
 * to the settings as saved. Render it in a `SettingsForm`, which takes what this returns as its `state`.
 */
export function useSettingsForm<Values extends object>({
	guildId,
	onSaved,
	schema,
	values,
}: SettingsFormOptions<Values>) {
	const queryClient = useQueryClient();
	const { data } = useSuspenseQuery(guildSettingsQueryOptions(guildId));
	const [saved, setSaved] = useState<boolean | null>(null);
	const settingsSchema = schema(data.guild.premium);

	const form = useAppForm({
		defaultValues: values(data.settings, data.guild),
		onSubmit: async ({ formApi, value }) => {
			// A request that never reached the server fails like one the API refused
			const result = await patchGuildSettings({
				data: { guildId, settings: parse(settingsSchema, value) },
			}).catch((error: unknown): SaveResult => ({ error: extractErrorMessage(error, "Please try again."), ok: false }));
			setSaved(result.ok);

			if (!result.ok) {
				// A failed save keeps the edits, for the retry
				console.error("Failed to save settings", result.error);
				toast.danger("Failed to save settings", { description: result.error });
				return;
			}

			onSaved?.(result);
			invalidateGuildSettings(queryClient, guildId);

			// When the saved settings can't be read back, the fields are left as they are, holding what was saved
			const fresh = await queryClient.query({ ...guildSettingsQueryOptions(guildId), staleTime: 0 }).catch(() => null);
			if (fresh) {
				formApi.reset(values(fresh.settings, fresh.guild));
			}
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: settingsSchema },
	});

	return { form, guild: data.guild, saved, settings: data.settings };
}

interface SettingsFormOptions<Values> {
	readonly guildId: string;
	/** Called with the API's answer to a save that went through. */
	onSaved?(result: Extract<SaveResult, { ok: true }>): void;
	schema(premium: boolean): GenericSchema<NoInfer<Values>, Partial<GuildSettings>>;
	values(settings: GuildSettings, guild: Guild): Values;
}

/** The page of a settings form, with its save button and, given `settingId`, the switch that turns the system on. */
export function SettingsForm({ children, description, section, settingId, state }: SettingsFormProps) {
	return (
		<state.form.AppForm>
			<DashboardPage description={description} section={section}>
				<FormElement saved={state.saved} settingId={settingId}>
					{children}
				</FormElement>
			</DashboardPage>
		</state.form.AppForm>
	);
}

function FormElement({ children, saved, settingId }: FormElementProps) {
	const form = useFormContext();

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields. The browser's own checks
		// would cancel the submit before it runs.
		<form className={PAGE_BODY_CLASS_NAME} noValidate onSubmit={handleSubmit}>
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
					{(isSubmitting) => <SaveButton pending={isSubmitting} success={saved} />}
				</form.Subscribe>
			</div>

			{children}
		</form>
	);
}

interface SettingsFormProps {
	readonly children: ReactNode;
	readonly description?: string;
	readonly section: DashboardSectionId;
	/** A boolean field of the form: the setting that turns the system on or off. */
	readonly settingId?: string;
	/** What `useSettingsForm` returned. */
	readonly state: {
		readonly form: { readonly AppForm: ComponentType<PropsWithChildren> };
		/** Whether the last save went through, `null` before the first one. */
		readonly saved: boolean | null;
	};
}

type FormElementProps = Pick<SettingsFormProps, "children" | "settingId"> & { readonly saved: boolean | null };
