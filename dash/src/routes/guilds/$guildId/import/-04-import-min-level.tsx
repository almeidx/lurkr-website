import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { MAX_IMPORT_MIN_LEVEL, MIN_IMPORT_MIN_LEVEL } from "./-schema.ts";

export function ImportMinLevel({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex w-fit flex-col gap-2">
			<Text
				docsPath="/guides/importing-levels-from-other-bots#minimum-level-option"
				htmlFor="minLevel"
				tooltip="The minimum level a member has to have to be in order to be imported. Lower levels than this number will not be imported."
			>
				Minimum level to be imported:
			</Text>

			<Input
				{...fieldAria(field)}
				id="minLevel"
				max={MAX_IMPORT_MIN_LEVEL}
				min={MIN_IMPORT_MIN_LEVEL}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				placeholder="Level"
				type="number"
				value={field.state.value}
			/>

			<FieldError field={field} />
		</div>
	);
}
