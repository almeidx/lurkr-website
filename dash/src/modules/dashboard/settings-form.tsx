import { Button, Label, Spinner, toast } from "@heroui/react";
import { type DeepValue, evaluate } from "@tanstack/react-form";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { isHTTPError } from "ky";
import { type ComponentType, type PropsWithChildren, type ReactNode, useState } from "react";
import { type GenericSchema, parse } from "valibot";
import { SubField } from "@/components/form/sub-field.tsx";
import { ToggleSurface } from "@/components/form/toggle-surface.tsx";
import type { ActionResult } from "@/lib/action-result.ts";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm, useFormContext } from "@/lib/form.ts";
import type { Guild, GuildSettings } from "@/modules/dashboard/api-types.ts";
import {
	guildSettingsQueryOptions,
	invalidateGuildSettings,
	patchGuildSettings,
	type SavedSettings,
} from "@/modules/dashboard/api.ts";
import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
import {
	loadedSettings,
	savedInactiveValues,
	type SettingsFormValues,
	settingsFormValues,
	settingsPatch,
	unsentInactiveValues,
} from "@/modules/dashboard/inactive-settings.ts";
import type { DashboardSectionId } from "@/modules/dashboard/sections.ts";
import { type LastSave, saveStatus, type SaveStatus } from "@/modules/dashboard/settings-save-state.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

/**
 * A form over the settings of a guild. `values` maps the saved settings to the form's values, and `schema` (for the
 * guild's premium status) checks those values and turns them into the settings to save. The form also holds, under
 * `inactive`, the inactive values of the tiered settings among its values (`SettingsFormValues`). A save sends the
 * edited settings and leaves the others alone (`settingsPatch`), and then resets the form to the settings as saved, but
 * for what was edited while it ran. Render it in a `SettingsForm`, which takes what this returns as its `state`.
 */
export function useSettingsForm<Values extends object>({ guildId, schema, values }: SettingsFormOptions<Values>) {
	const queryClient = useQueryClient();
	const { data } = useSuspenseQuery(guildSettingsQueryOptions(guildId));
	const [lastSave, setLastSave] = useState<LastSave | null>(null);
	// An object schema ignores the keys it doesn't name, here `inactive`, which nothing edits but to remove values
	const settingsSchema = schema(data.guild.premium) as GenericSchema<
		SettingsFormValues<Values>,
		Partial<GuildSettings>
	>;
	const defaultValues = settingsFormValues(values(data.settings, data.guild), data.inactive);
	// The settings the form was filled from, which are what its edits are told by: the cached ones move on when a refetch
	// brings another admin's changes, and the form then keeps its values
	const [filled, setFilled] = useState({ data, values: defaultValues });
	// The settings of saves that got no answer. The API may have stored them, so the next save sends them whatever they
	// were loaded as
	const [unanswered, setUnanswered] = useState<Partial<Record<keyof GuildSettings, undefined>>>({});

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ formApi, value }) => {
			const settings = guildSettingsQueryOptions(guildId);
			const readSettings = async () => {
				// `always`: without a connection it fails, instead of leaving the button on "Saving…" until there is one
				await queryClient.query({ ...settings, networkMode: "always", staleTime: 0 });
				// Read from the cache, which keeps the objects that did not change: the embed's fields have their keys by object,
				// and with those of the answer itself the form would not hold the values it is given on the next render
				return queryClient.getQueryData(settings.queryKey);
			};
			const failure = (error: unknown): ActionResult<SavedSettings> => ({
				error: extractErrorMessage(error, "Please try again."),
				ok: false,
			});

			const loaded = loadedSettings(schema(filled.data.guild.premium), filled.values, filled.data.settings);
			const patch = settingsPatch(
				{ ...loaded, ...unanswered },
				parse(settingsSchema, value),
				filled.values.inactive,
				value.inactive,
			);
			// The API refuses an empty patch. With nothing edited everything is saved already, and what is left to do is to show
			// what others changed meanwhile: a save that cannot do that fails, as it would have with something to send
			const isEdited = Object.keys(patch).length > 0;
			const result: ActionResult<SavedSettings> = isEdited
				? await patchGuildSettings(guildId, patch).then(
						(saved) => ({ ...saved, ok: true }),
						(error: unknown) => {
							// A request without an answer fails like one the API refused
							if (!isHTTPError(error)) {
								setUnanswered({
									...unanswered,
									...Object.fromEntries(Object.keys(patch).map((key) => [key, undefined])),
								});
							}
							return failure(error);
						},
					)
				: // A refetch that is on its way would be waited for: without a connection until there is one, and otherwise for an
					// answer that may be older than this save
					await queryClient
						.cancelQueries({ exact: true, queryKey: settings.queryKey })
						.then(readSettings)
						.then(() => ({ ok: true, untrackedMentionedRoleIds: [] }), failure);

			if (!result.ok) {
				// A failed save keeps the edits, for the retry
				setLastSave((previous) => ({
					status: "failed",
					untrackedMentionedRoleIds: previous?.untrackedMentionedRoleIds ?? [],
					values: value,
				}));
				console.error("Failed to save settings", result.error);
				toast.danger("Failed to save settings", { description: result.error });
				return;
			}

			const { untrackedMentionedRoleIds } = result;
			setLastSave({ status: "saved", untrackedMentionedRoleIds, values: value });
			setUnanswered({});
			if (isEdited) {
				invalidateGuildSettings(queryClient, guildId);
			}

			const fresh = isEdited ? await readSettings().catch(() => null) : queryClient.getQueryData(settings.queryKey);
			// When the saved settings couldn't be read back, the fields are left as they are, holding what was saved, and the
			// cached settings, which are older, are asked for once more
			const saved = fresh
				? settingsFormValues(values(fresh.settings, fresh.guild), fresh.inactive)
				: { ...value, inactive: savedInactiveValues(loaded, patch, filled.values.inactive, value.inactive) };
			setLastSave({ status: "saved", untrackedMentionedRoleIds, values: saved });
			// Not left to the check below: it sees no change when the settings read back equal the cached ones, which are older
			// than the last save if that one could not be read back
			setFilled({ data: fresh ?? data, values: saved });
			const held = formApi.state.values;
			if (fresh) {
				formApi.reset(saved);
				// What was edited while the save ran is not part of it, and stays for the next one. The casts name the type of a
				// field: a generic form cannot work out the type at a field's path
				for (const key of Object.keys(value) as (keyof Values & string)[]) {
					if (key !== "inactive" && !evaluate(held[key], value[key])) {
						formApi.setFieldValue(key, held[key] as DeepValue<SettingsFormValues<Values>, typeof key>);
					}
				}
			} else {
				void queryClient.invalidateQueries({ exact: true, queryKey: settings.queryKey });
			}

			const inactive = unsentInactiveValues(filled.values.inactive, held.inactive, saved.inactive);
			if (!evaluate(formApi.state.values.inactive, inactive)) {
				formApi.setFieldValue("inactive", inactive as DeepValue<SettingsFormValues<Values>, "inactive">);
			}
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: settingsSchema },
	});

	// The form takes the new default values itself for as long as it is untouched, and after a save it is reset to them
	if (filled.data !== data && !form.state.isTouched) {
		setFilled({ data, values: defaultValues });
	}

	return { form, guild: data.guild, lastSave, settings: data.settings };
}

interface SettingsFormOptions<Values> {
	readonly guildId: string;
	schema(premium: boolean): GenericSchema<NoInfer<Values>, Partial<GuildSettings>>;
	values(settings: GuildSettings, guild: Guild): Values;
}

/** The page of a settings form, with its save button and, given `settingId`, the switch that turns the system on. */
export function SettingsForm<Values>({ after, children, section, settingId, state }: SettingsFormProps<Values>) {
	return (
		<state.form.AppForm>
			<DashboardPage section={section}>
				<DashboardPageBody>
					<FormElement lastSave={state.lastSave} settingId={settingId}>
						{children}
					</FormElement>

					{after}
				</DashboardPageBody>
			</DashboardPage>
		</state.form.AppForm>
	);
}

function FormElement({ children, lastSave, settingId }: FormElementProps) {
	const form = useFormContext();

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the fields. The browser's own checks
		// would cancel the submit before it runs.
		<form className="flex flex-col gap-4" noValidate onSubmit={submitHandler(form)}>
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

				<form.Subscribe selector={(state) => saveStatus(state, lastSave)}>
					{(status) => <SaveButton status={status} />}
				</form.Subscribe>
			</div>

			{children}
		</form>
	);
}

const SAVE_LABELS = { failed: "Failed", idle: "Save settings", saved: "Saved!" };

function SaveButton({ status }: { readonly status: SaveStatus }) {
	// Before hydration the browser would submit the form itself, with the settings in the URL. As the form's default
	// button, a disabled one also keeps Enter in a field from submitting it.
	const hydrated = useHydrated();

	return (
		<Button
			className="w-40"
			isDisabled={!hydrated}
			isPending={status === "saving"}
			type="submit"
			variant={status === "failed" ? "danger" : "primary"}
		>
			{status === "saving" ? (
				<>
					<Spinner color="current" size="sm" />
					Saving…
				</>
			) : (
				SAVE_LABELS[status]
			)}
		</Button>
	);
}

interface SettingsFormProps<Values> {
	/** Goes under the form, outside it: for what must not submit the settings, such as a search box. */
	readonly after?: ReactNode;
	readonly children: ReactNode;
	readonly section: DashboardSectionId;
	/** A boolean field of the form: the setting that turns the system on or off. */
	readonly settingId?: BooleanFieldName<Values>;
	/** What `useSettingsForm` returned. */
	readonly state: {
		readonly form: {
			readonly AppForm: ComponentType<PropsWithChildren>;
			readonly state: { readonly values: Values };
		};
		/** How the last save went, `null` before the first one. */
		readonly lastSave: LastSave | null;
	};
}

type BooleanFieldName<Values> = {
	[Name in keyof Values & string]: Values[Name] extends boolean ? Name : never;
}[keyof Values & string];

interface FormElementProps {
	readonly children: ReactNode;
	readonly lastSave: LastSave | null;
	readonly settingId: string | undefined;
}
