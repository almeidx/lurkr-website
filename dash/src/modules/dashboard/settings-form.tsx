import { Button, Label, Spinner, toast } from "@heroui/react";
import type { DeepValue } from "@tanstack/react-form";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { type ComponentType, type PropsWithChildren, type ReactNode, useState } from "react";
import { type GenericSchema, parse } from "valibot";
import { SubField } from "@/components/form/sub-field.tsx";
import { ToggleSurface } from "@/components/form/toggle-surface.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm, useFormContext } from "@/lib/form.ts";
import type { Guild, GuildSettings } from "@/modules/dashboard/api-types.ts";
import {
	guildSettingsQueryOptions,
	invalidateGuildSettings,
	patchGuildSettings,
	type SaveResult,
} from "@/modules/dashboard/api.ts";
import { DashboardPage, PAGE_BODY_CLASS_NAME } from "@/modules/dashboard/dashboard-page.tsx";
import {
	savedInactiveValues,
	type SettingsFormValues,
	settingsFormValues,
	settingsPatch,
} from "@/modules/dashboard/inactive-settings.ts";
import type { DashboardSectionId } from "@/modules/dashboard/sections.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

/**
 * A form over the settings of a guild. `values` maps the saved settings to the form's values, and `schema` (for the
 * guild's premium status) checks those values and turns them into the settings to save. The form also holds, under
 * `inactive`, the inactive values of the tiered settings among its values (`SettingsFormValues`), which a save keeps
 * or deletes as `settingsPatch` decides. After a save the form is reset to the settings as saved. Render it in a
 * `SettingsForm`, which takes what this returns as its `state`.
 */
export function useSettingsForm<Values extends object>({ guildId, schema, values }: SettingsFormOptions<Values>) {
	const queryClient = useQueryClient();
	const { data } = useSuspenseQuery(guildSettingsQueryOptions(guildId));
	const [lastSave, setLastSave] = useState<SaveResult | null>(null);
	// An object schema ignores the keys it doesn't name, here `inactive`, which nothing edits but to remove values
	const settingsSchema = schema(data.guild.premium) as GenericSchema<
		SettingsFormValues<Values>,
		Partial<GuildSettings>
	>;
	const defaultValues = settingsFormValues(values(data.settings, data.guild), data.inactive);

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ formApi, value }) => {
			// A request that never reached the server fails like one the API refused
			const result = await patchGuildSettings({
				data: { guildId, settings: settingsPatch(parse(settingsSchema, value), defaultValues, value) },
			}).catch((error: unknown): SaveResult => ({ error: extractErrorMessage(error, "Please try again."), ok: false }));
			setLastSave(result);

			if (!result.ok) {
				// A failed save keeps the edits, for the retry
				console.error("Failed to save settings", result.error);
				toast.danger("Failed to save settings", { description: result.error });
				return;
			}

			invalidateGuildSettings(queryClient, guildId);

			const settings = guildSettingsQueryOptions(guildId);
			const fresh = await queryClient.query({ ...settings, staleTime: 0 }).catch(() => null);
			if (fresh) {
				formApi.reset(settingsFormValues(values(fresh.settings, fresh.guild), fresh.inactive));
			} else {
				// The saved settings couldn't be read back. The fields are left as they are, holding what was saved, and the
				// cached settings, which are older, are asked for once more. The save deleted the inactive values of each
				// setting it changed, so those leave the form too
				// The cast names the type of the `inactive` field: a generic form cannot work out the type at a field's path
				const inactive = savedInactiveValues(defaultValues, value) as DeepValue<SettingsFormValues<Values>, "inactive">;
				formApi.setFieldValue("inactive", inactive);
				void queryClient.invalidateQueries({ exact: true, queryKey: settings.queryKey });
			}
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
	values(settings: GuildSettings, guild: Guild): Values;
}

/** The page of a settings form, with its save button and, given `settingId`, the switch that turns the system on. */
export function SettingsForm<Values>({ children, description, section, settingId, state }: SettingsFormProps<Values>) {
	return (
		<state.form.AppForm>
			<DashboardPage description={description} section={section}>
				<FormElement saved={state.lastSave?.ok ?? null} settingId={settingId}>
					{children}
				</FormElement>
			</DashboardPage>
		</state.form.AppForm>
	);
}

function FormElement({ children, saved, settingId }: FormElementProps) {
	const form = useFormContext();

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields. The browser's own checks
		// would cancel the submit before it runs.
		<form className={PAGE_BODY_CLASS_NAME} noValidate onSubmit={submitHandler(form)}>
			<div className="flex flex-col gap-3 md:flex-row md:items-center">
				{settingId ? (
					<SubField<boolean> name={settingId}>
						{(field) => (
							<ToggleSurface
								checked={field.state.value}
								id={settingId}
								label={<Label htmlFor={settingId}>Turn this system on or off</Label>}
								onChange={field.handleChange}
							/>
						)}
					</SubField>
				) : null}

				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(isSubmitting) => <SaveButton pending={isSubmitting} success={saved} />}
				</form.Subscribe>
			</div>

			{children}
		</form>
	);
}

function SaveButton({ pending, success }: SaveButtonProps) {
	// Before hydration the browser would submit the form itself, with the settings in the URL. As the form's default
	// button, a disabled one also keeps Enter in a field from submitting it.
	const hydrated = useHydrated();

	return (
		<Button
			className="w-40"
			isDisabled={!hydrated}
			isPending={pending}
			type="submit"
			variant={success === false ? "danger" : "primary"}
		>
			{pending ? (
				<>
					<Spinner color="current" size="sm" />
					Saving…
				</>
			) : success === null ? (
				"Save settings"
			) : success ? (
				"Saved!"
			) : (
				"Failed"
			)}
		</Button>
	);
}

interface SettingsFormProps<Values> {
	readonly children: ReactNode;
	readonly description?: string;
	readonly section: DashboardSectionId;
	/** A boolean field of the form: the setting that turns the system on or off. */
	readonly settingId?: BooleanFieldName<Values>;
	/** What `useSettingsForm` returned. */
	readonly state: {
		readonly form: {
			readonly AppForm: ComponentType<PropsWithChildren>;
			readonly state: { readonly values: Values };
		};
		/** The answer to the last save, `null` before the first one. */
		readonly lastSave: SaveResult | null;
	};
}

type BooleanFieldName<Values> = {
	[Name in keyof Values & string]: Values[Name] extends boolean ? Name : never;
}[keyof Values & string];

interface FormElementProps {
	readonly children: ReactNode;
	readonly saved: boolean | null;
	readonly settingId: string | undefined;
}

interface SaveButtonProps {
	readonly pending: boolean;
	/** Whether the last save went through, `null` before the first one. */
	readonly success: boolean | null;
}
