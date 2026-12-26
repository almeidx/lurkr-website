# Forms

Forms use TanStack Form (`@tanstack/react-form`) with valibot schemas, which
TanStack Form reads as Standard Schemas. What every form shares is in
`dash/src/lib/form.ts`: `useAppForm`, `formValidationLogic`,
`scrollToFirstError`, `submitHandler` (the `onSubmit` of a `<form>`) and
`errorMessages`.

## Settings forms

A settings page (`dash/src/modules/dashboard/<section>/<section>-page.tsx`)
creates its form with `useSettingsForm` from
`dash/src/modules/dashboard/settings-form.tsx` and hands what it returned to
`SettingsForm`, which renders the page's heading (named by `section`, an id of
`sections.ts`), the form and its save button:

```tsx
const settingsForm = useSettingsForm({ guildId, schema: autoPublishingSchema, values: autoPublishingValues });
const { form, guild } = settingsForm;

return (
	<SettingsForm description="…" section="auto-publishing" state={settingsForm}>
		<Section>
			<form.Field name="autoPublishChannels">
				{(field) => (
					<LimitedSelector
						channels={announcementChannels}
						field={field}
						inputId="automatically-publish-announcement-channels"
						label="Channel"
						limit="autoPublishChannels"
						premium={guild.premium}
					/>
				)}
			</form.Field>
		</Section>
	</SettingsForm>
);
```

`settingId` names the boolean field that turns the section's system on or off;
its switch then sits in the heading. `useSettingsForm` also returns `settings`
(the saved settings) and `lastSave` (how the last save went, for what a save
reports beyond success).

The section's `schema.ts` exports:

- **`xValues(settings)`**, mapping the saved settings to the form's values, and
  the `XValues` type. Values are what the inputs hold: booleans for switches,
  id arrays for selectors, `null` for an empty single pick, objects and arrays
  as they are (never JSON strings). A number typed in a text box stays the
  string that was typed, so the schema can report `""` or `"12a"`.
- **`xSchema(premium)`**, a valibot schema whose input is `XValues` and whose
  output is the settings to save. It is the only validator: put a rule that
  spans fields in a `forward(check(…), ["field"])`, so its message shows under
  that field.

A save sends only the settings that were edited since the form was filled
(`settingsPatch` in `dash/src/modules/dashboard/inactive-settings.ts`), so it
leaves alone what another admin changed meanwhile. "Edited" compares what the
schema makes of the values, not the values themselves. A setting that means
nothing without another one (a list of channels and its mode) is sent with it:
add such a pair to `READ_WITH`. With nothing edited the settings are only read
again.

After a save the form resets to the settings as the API stored them, except for
what was edited while the save ran. A failed save keeps the edits and shows a
toast. The save button says how the last save went only while the form holds
the values of that save (`saveStatus`).

### Inactive values

A guild without Premium sees only the free allowance of each tiered setting
(`TIERED_SETTINGS` in `dash/src/modules/dashboard/api-types.ts`); the API
returns the rest as `inactive`. `useSettingsForm` puts those of the page's
tiered settings under the form's `inactive` key (`SettingsFormValues`), next to
`xValues`, so a page and its schema don't name them. The control of a tiered
setting shows them under it from `inactive.<setting>` (`InactiveListField`, or
a `SubField` for rows and the mention cooldown): removing one is an edit of
that field. While the setting's own field is not its loaded value
(`useIsLoadedValue`), an `InactiveWarning` says that saving deletes them. For a
setting that was not edited, `settingsPatch` sends the ones that remain when
some were removed.

## Fields

A leaf component takes the `field` (`AnyFieldApi`) and renders its control,
its label and `<FieldError field={field} />` under it. The controls in
`dash/src/components/form/` (`Input`, `Toggle`, `Slider`, `Radio`,
`MultiSelect`, `ColorPicker`) are controlled (`value`/`checked` and
`onChange`) and know nothing about forms; spread `fieldAria(field)` on the
element that receives focus, and call `field.handleBlur` on blur. Both, and
`selectionProps(field)`/`singlePickProps(field)` for a picker, are in
`dash/src/components/form/field-error.tsx`. Read values
where they render (`form.Field`, `form.Subscribe`, `useStore(form.store, …)`)
so a change re-renders the leaf, not the page.

What is always one setting with its label takes the `field` itself and renders
its label and errors: `ToggleField` (a switch), `CreatableList` and
`EntryList` (a list with a row to add an entry) in `components/form/`, and in
`dash/src/modules/dashboard/` the pickers of a guild's channels or roles,
`LimitedSelector` (as many as the guild's plan allows, by the name of its
limit in `limits.ts`) and `SingleSelector`. Pass `channels` or `roles` to
either. `MessageField` in `modules/dashboard/messages/` is a message template
with its optional embed and preview.

A schema issue lands in the form's field meta under its path, such as
`xpMessageEmbed.fields[1].name`, so an editor of an object or a list shows each
error under the input it is about by binding that input as a field of its own,
named under the editor's field: `SubField` from
`dash/src/components/form/sub-field.tsx` is a `form.Field` of the
surrounding form (`useFormContext()`) under a name built at runtime, typed with
its value. The embed builder takes the name of its field, which holds
`EmbedValues` (`embedValues(embed)`, checked and turned back into the embed by
`embedValuesSchema`, in
`dash/src/modules/dashboard/messages/embed/embed-values.ts`),
and binds each input as `${name}.title`, `${name}.fields[${index}].name` and so
on, and its list of fields as `<SubField mode="array">` with
`pushValue`/`removeValue`. A list edited through one input (`CreatableList`)
has no input per entry: it reads the entries' errors (`${field.name}[${index}]`)
from the form's store and shows them under its input, each after the entry it
is about.

## Validation

Nothing is checked until the first submit, which checks the whole form; from
then on the form is checked as values change, so an error goes as soon as it
is fixed (`formValidationLogic`). A form without it is never validated: every
form passes `validationLogic: formValidationLogic` and its schema as
`validators: { onDynamic: schema }`. A submit with errors brings the first one
into view (`onSubmitInvalid: scrollToFirstError`).

The `<form>` is `noValidate`, and inputs don't take `required`, `pattern`,
`minLength` or `maxLength`: the browser's checks would cancel the submit with
its own bubble before the schema runs. Keep the input `type`, which picks the
keyboard.
