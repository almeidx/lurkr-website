import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";

export function LevelingInThreads({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text
					docsPath="/guides/leveling-automation#toggling-leveling-in-threads"
					htmlFor="xpInThreads"
					tooltip="Choose if members can gain experience in threads/posts created in channels that are leveling channels."
				>
					Allow members to gain experience in threads?{" "}
				</Text>

				<Toggle
					{...fieldAria(field)}
					checked={field.state.value}
					id="xpInThreads"
					onBlur={field.handleBlur}
					onChange={field.handleChange}
				/>
			</div>

			<FieldError field={field} />
		</div>
	);
}
