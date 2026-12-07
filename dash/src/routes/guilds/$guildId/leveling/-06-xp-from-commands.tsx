import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";

export function XpFromCommands({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text htmlFor="xpFromCommands">Allow members to gain experience from bot slash commands?</Text>
				<Toggle
					{...fieldAria(field)}
					checked={field.state.value}
					id="xpFromCommands"
					onBlur={field.handleBlur}
					onChange={field.handleChange}
				/>
			</div>

			<FieldError field={field} />
		</div>
	);
}
