import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Slider } from "@/components/form/slider.tsx";
import { Text } from "@/components/form/text.tsx";
import { MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/modules/dashboard/multipliers/limits.ts";

export function GlobalMultipliers({ field }: { readonly field: AnyFieldApi }) {
	return (
		<>
			<Text
				docsPath="/guides/setting-up-leveling-multipliers#setting-global-multipliers"
				htmlFor="xpGlobalMultiplier"
				tooltip="Change how fast your members will gain experience. This only changes the amount of experience gained per message, not how often a message will receive experience."
			>
				Set a global multiplier that applies to everyone in the server…
			</Text>

			<div className="flex flex-col gap-2">
				<Slider
					{...fieldAria(field)}
					id="xpGlobalMultiplier"
					max={MAX_XP_MULTIPLIER_VALUE}
					min={MIN_XP_MULTIPLIER_VALUE}
					onBlur={field.handleBlur}
					onChange={field.handleChange}
					step={MIN_XP_MULTIPLIER_VALUE}
					steps={[0, 1, 2, 3, 4, 5]}
					value={field.state.value}
				/>

				<FieldError field={field} />
			</div>
		</>
	);
}
