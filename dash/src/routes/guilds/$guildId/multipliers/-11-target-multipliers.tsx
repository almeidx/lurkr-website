import { type Dispatch, type SetStateAction, useState } from "react";
import Plus from "~icons/gravity-ui/plus";
import { ChannelSelector } from "@/components/dashboard/ChannelSelector.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { Label } from "@/components/dashboard/Label.tsx";
import { RemoveButton } from "@/components/dashboard/RemoveButton.tsx";
import { RoleSelector } from "@/components/dashboard/RoleSelector.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { limitFor, limitLabel, MAX_XP_MULTIPLIER_VALUE, MIN_XP_MULTIPLIER_VALUE } from "@/lib/guild-config.ts";
import { type Channel, type Role, type XpMultiplier, XpMultiplierType } from "@/lib/guild.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { mapChannelIdsToChannels } from "@/utils/map-channel-ids-to-channels.ts";
import { mapRoleIdsToRoles } from "@/utils/map-role-ids-to-roles.ts";
import { CreateMultiplierButton } from "./-create-multiplier-button.tsx";

const TARGET_NAMES = {
	[XpMultiplierType.Channel]: { plural: "channels", singular: "channel" },
	[XpMultiplierType.Role]: { plural: "roles", singular: "role" },
} as const;

export function TargetMultipliers({
	channels,
	multipliers,
	premium,
	roles,
	setMultipliers,
	type,
}: TargetMultipliersProps) {
	const [newTargets, setNewTargets] = useState<readonly Snowflake[]>([]);
	// Changed by every added multiplier, for the picker of the next one to start empty as `newTargets` does
	const [newTargetsKey, setNewTargetsKey] = useState(0);
	const [newMultiplier, setNewMultiplier] = useState("");

	const typeMultipliers = multipliers.filter((multiplier) => multiplier.type === type);
	const existingMultiplierValues = typeMultipliers.map(({ multiplier }) => multiplier);
	const maxMultipliers = limitFor("xpMultipliers", premium);
	const maxTargets = limitFor("xpMultiplierTargets", premium);
	const { plural: targetName, singular: targetNoun } = TARGET_NAMES[type];

	function handleCreateMultiplier() {
		const multiplier = Number.parseFloat(newMultiplier);

		if (
			Number.isNaN(multiplier) ||
			multiplier < MIN_XP_MULTIPLIER_VALUE ||
			multiplier > MAX_XP_MULTIPLIER_VALUE ||
			newTargets.length === 0 ||
			newTargets.length > maxTargets ||
			multipliers.length >= maxMultipliers
		) {
			return;
		}

		setMultipliers((prev) =>
			[...prev, { id: crypto.randomUUID(), multiplier, targets: [...newTargets], type }].sort(
				(a, b) => a.multiplier - b.multiplier,
			),
		);

		setNewTargets([]);
		setNewTargetsKey((key) => key + 1);
		setNewMultiplier("");
	}

	function handleDeleteMultiplier(id: string) {
		setMultipliers((prev) => prev.filter((multiplier) => multiplier.id !== id));
	}

	function handleChangeTargets(id: string, targets: Snowflake[]) {
		setMultipliers((prev) =>
			prev.map((multiplier) => (multiplier.id === id ? { ...multiplier, targets } : multiplier)),
		);
	}

	return (
		<>
			<div className="flex flex-wrap items-center gap-3">
				<Text htmlFor={`${targetNoun}-selector`}>Select your {targetName}:</Text>

				<TargetSelector
					aria-label={`New multiplier ${targetName}`}
					channels={channels}
					inputId={`${targetNoun}-selector`}
					key={newTargetsKey}
					max={maxTargets}
					onChange={setNewTargets}
					roles={roles}
					targets={[]}
					type={type}
				/>

				<Text htmlFor={`new-${targetNoun}-multiplier`}>and the multiplier to apply to them:</Text>

				<Input
					id={`new-${targetNoun}-multiplier`}
					max={MAX_XP_MULTIPLIER_VALUE}
					min={MIN_XP_MULTIPLIER_VALUE}
					name={null}
					onChange={(event) => setNewMultiplier(event.target.value)}
					placeholder="Enter a multiplier…"
					step={MIN_XP_MULTIPLIER_VALUE}
					type="number"
					value={newMultiplier}
				/>

				<CreateMultiplierButton
					existingMultiplierValues={existingMultiplierValues}
					handleCreateMultiplier={handleCreateMultiplier}
					maxMultipliers={maxMultipliers}
					multiplierCount={multipliers.length}
					newMultiplier={newMultiplier}
					newTargets={newTargets}
				>
					<Plus />
				</CreateMultiplierButton>
			</div>

			{typeMultipliers.length ? (
				<>
					<Label sub={limitLabel("xpMultiplierTargets", `${targetName} total`)}>
						Manage your {targetNoun} multipliers…
					</Label>

					{typeMultipliers.map(({ id, multiplier, targets }) => (
						<div className="flex items-center gap-4" key={id}>
							<RemoveButton
								aria-label={`Remove the ${multiplier}x ${targetNoun} multiplier`}
								onPress={() => handleDeleteMultiplier(id)}
							>
								{multiplier}
							</RemoveButton>

							<TargetSelector
								channels={channels}
								aria-label={`${multiplier}x multiplier ${targetName}`}
								inputId={`${targetNoun}-multipliers-${id}`}
								max={maxTargets}
								onChange={(newTargets) => handleChangeTargets(id, newTargets)}
								roles={roles}
								targets={targets}
								type={type}
							/>
						</div>
					))}
				</>
			) : null}
		</>
	);
}

function TargetSelector({
	"aria-label": ariaLabel,
	channels,
	inputId,
	max,
	onChange,
	roles,
	targets,
	type,
}: TargetSelectorProps) {
	if (type === XpMultiplierType.Role) {
		return (
			<RoleSelector
				defaultValues={mapRoleIdsToRoles(targets, roles)}
				aria-label={ariaLabel}
				inputId={inputId}
				max={max}
				onChange={(values) => onChange(values.map(({ id }) => id))}
				roles={roles}
			/>
		);
	}

	return (
		<ChannelSelector
			channels={channels}
			defaultValues={mapChannelIdsToChannels(targets, channels)}
			aria-label={ariaLabel}
			inputId={inputId}
			max={max}
			onChange={(values) => onChange(values.map(({ id }) => id))}
		/>
	);
}

interface TargetSelectorProps {
	readonly channels: Channel[];
	readonly "aria-label": string;
	readonly inputId: string;
	readonly max: number;
	onChange(targets: Snowflake[]): void;
	readonly roles: Role[];
	readonly targets: Snowflake[];
	readonly type: XpMultiplierType;
}

interface TargetMultipliersProps {
	readonly channels: Channel[];
	readonly multipliers: readonly XpMultiplier[];
	readonly premium: boolean;
	readonly roles: Role[];
	readonly setMultipliers: Dispatch<SetStateAction<XpMultiplier[]>>;
	readonly type: XpMultiplierType;
}
