import { Description } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { MAX_XP_PER_MESSAGE, MIN_XP_PER_MESSAGE } from "@/lib/guild-config.ts";

export function XpPerMessageRange({ maxField, minField }: XpPerMessageRangeProps) {
	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center">
				<Label>Set the XP range awarded per message…</Label>

				<DocsBubble
					path="/guides/leveling-automation#xp-per-message-range"
					tooltip="Each message awards a random amount of XP between these two values. The minimum must be less than or equal to the maximum."
				/>
			</div>

			<div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
				<XpPerMessageInput field={minField} id="xpPerMessageMin" label="Minimum XP" placeholder="Min XP" />

				<div className="hidden items-center justify-center md:flex">
					<div className="h-16 w-px bg-separator-tertiary" />
				</div>

				<XpPerMessageInput field={maxField} id="xpPerMessageMax" label="Maximum XP" placeholder="Max XP" />
			</div>

			<Description>
				Default: 15-40 XP per message. Each message will award a random amount of XP between your minimum and maximum
				values.
			</Description>
		</div>
	);
}

function XpPerMessageInput({ field, id, label, placeholder }: XpPerMessageInputProps) {
	return (
		<div className="flex min-w-0 flex-col gap-2">
			<Label htmlFor={id} sub={`Between ${MIN_XP_PER_MESSAGE}-${MAX_XP_PER_MESSAGE}`}>
				{label}
			</Label>
			<Input
				{...fieldAria(field)}
				className="w-full min-w-0 lg:min-w-48"
				id={id}
				max={MAX_XP_PER_MESSAGE}
				min={MIN_XP_PER_MESSAGE}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				placeholder={`${placeholder} (${MIN_XP_PER_MESSAGE}-${MAX_XP_PER_MESSAGE})`}
				type="number"
				value={field.state.value}
			/>
			<FieldError field={field} />
		</div>
	);
}

interface XpPerMessageRangeProps {
	readonly maxField: AnyFieldApi;
	readonly minField: AnyFieldApi;
}

interface XpPerMessageInputProps {
	readonly field: AnyFieldApi;
	readonly id: string;
	readonly label: string;
	readonly placeholder: string;
}
