import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Radio, RadioGroup } from "@/components/dashboard/Radio.tsx";
import { XpChannelMode } from "@/lib/guild.ts";

export function LevelingChannelMode({ field }: { readonly field: AnyFieldApi }) {
	const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid } = fieldAria(field);

	return (
		<div className="flex flex-col gap-2">
			<RadioGroup
				aria-describedby={ariaDescribedBy}
				aria-label="Leveling channel mode"
				className="w-fit"
				isInvalid={ariaInvalid}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				value={field.state.value}
				variant="secondary"
			>
				<Radio value={XpChannelMode.Whitelist}>Allow leveling only in these channels…</Radio>
				<Radio value={XpChannelMode.Blacklist}>Allow leveling in all channels except…</Radio>
			</RadioGroup>

			<FieldError field={field} />
		</div>
	);
}
