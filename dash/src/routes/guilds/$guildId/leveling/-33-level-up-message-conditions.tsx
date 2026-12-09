import type { AnyFieldApi } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { CreatableList } from "@/components/dashboard/CreatableList.tsx";
import { DocsBubble } from "@/components/dashboard/DocsBubble.tsx";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import {
	MAX_XP_ANNOUNCE_LEVEL,
	MAX_XP_ANNOUNCE_LEVELS,
	MAX_XP_ANNOUNCE_MINIMUM_LEVEL,
	MAX_XP_ANNOUNCE_MULTIPLE_OF,
	MIN_XP_ANNOUNCE_LEVEL,
	MIN_XP_ANNOUNCE_MINIMUM_LEVEL,
	MIN_XP_ANNOUNCE_MULTIPLE_OF,
} from "@/lib/guild-config.ts";

const DOCS_PATH = "/guides/customize-level-up-messages#when-to-send-the-level-up-message";

export function AnnounceLevels({ field }: { readonly field: AnyFieldApi }) {
	return (
		<CreatableList
			field={field}
			inputId="level-up-message-levels"
			max={MAX_XP_ANNOUNCE_LEVELS}
			placeholder="Type something and press enter, e.g. 10"
		>
			<div className="mt-2 flex items-center">
				<Label sub={`Max. ${MAX_XP_ANNOUNCE_LEVELS} levels between ${MIN_XP_ANNOUNCE_LEVEL}-${MAX_XP_ANNOUNCE_LEVEL}`}>
					Set the <span className="font-semibold">specific</span> levels you want the level up message to be sent at…
				</Label>

				<DocsBubble
					path={DOCS_PATH}
					tooltip="Choose exactly what levels will trigger the level up message. All other levels will be ignored."
				/>
			</div>
		</CreatableList>
	);
}

export function AnnounceMinimumLevel({ field }: { readonly field: AnyFieldApi }) {
	return (
		<LevelInput
			field={field}
			id="xpAnnounceMinimumLevel"
			label={
				<>
					Set the <span className="font-semibold">minimum</span> level you want the level up message to be sent at…
				</>
			}
			max={MAX_XP_ANNOUNCE_MINIMUM_LEVEL}
			min={MIN_XP_ANNOUNCE_MINIMUM_LEVEL}
			placeholder="Write the minimum level you want…"
			tooltip="Select the level at which you want to receive the level up message. Any levels lower than the chosen level won't trigger the message."
		/>
	);
}

export function AnnounceMultipleOf({ field }: { readonly field: AnyFieldApi }) {
	return (
		<LevelInput
			field={field}
			id="xpAnnounceMultipleOf"
			label={
				<>
					Set the <span className="font-semibold">factor</span> for levels you want the level up message to be sent at…
				</>
			}
			max={MAX_XP_ANNOUNCE_MULTIPLE_OF}
			min={MIN_XP_ANNOUNCE_MULTIPLE_OF}
			placeholder="Write the factor for levels you want…"
			tooltip="Choosing a factor will only send the level up message to levels which are a multiple of the chosen factor. Selecting 5 will send the message at levels 5, 10, 15, etc."
		/>
	);
}

export function AnnounceOnlyXpRoles({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text
					docsPath={DOCS_PATH}
					htmlFor="xpAnnounceOnlyXpRoles"
					tooltip="Choose whether only levels with Role Rewards should trigger the level up message."
				>
					Only send the level up message for levels with Role Rewards?{" "}
				</Text>

				<Toggle
					{...fieldAria(field)}
					checked={field.state.value}
					id="xpAnnounceOnlyXpRoles"
					onBlur={field.handleBlur}
					onChange={field.handleChange}
				/>
			</div>

			<FieldError field={field} />
		</div>
	);
}

function LevelInput({ field, id, label, max, min, placeholder, tooltip }: LevelInputProps) {
	return (
		<>
			<div className="mt-2 flex items-center">
				<Label htmlFor={id} sub={`Between level ${min}-${max}`}>
					{label}
				</Label>

				<DocsBubble path={DOCS_PATH} tooltip={tooltip} />
			</div>

			<Input
				{...fieldAria(field)}
				id={id}
				max={max}
				min={min}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				placeholder={placeholder}
				type="number"
				value={field.state.value}
			/>

			<FieldError field={field} />
		</>
	);
}

interface LevelInputProps {
	readonly field: AnyFieldApi;
	readonly id: string;
	readonly label: ReactNode;
	readonly max: number;
	readonly min: number;
	readonly placeholder: string;
	readonly tooltip: string;
}
