import { Description, Label, Link, ListBox, Select } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import amariIcon from "@/assets/bots/amari.webp";
import mee6Icon from "@/assets/bots/mee6.svg";
import polarisIcon from "@/assets/bots/polaris.svg";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import { LevelingImportBot } from "@/modules/dashboard/import/api-types.ts";

interface BotEntry {
	icon: string;
	name: LevelingImportBot;
	disabled?: boolean;
	disabledReason?: string;
}

const bots: BotEntry[] = [
	{ icon: mee6Icon, name: LevelingImportBot.Mee6 },
	{ disabled: true, disabledReason: "Amari's API has been taken down", icon: amariIcon, name: LevelingImportBot.Amari },
	{
		disabled: true,
		disabledReason: "Polaris' API has been retired",
		icon: polarisIcon,
		name: LevelingImportBot.Polaris,
	},
];

export function BotSelector({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<Select
				aria-describedby={fieldAria(field)["aria-describedby"]}
				isInvalid={!field.state.meta.isValid}
				onBlur={field.handleBlur}
				onChange={(key) => field.handleChange(key)}
				placeholder="Select your current bot"
				value={field.state.value}
				variant="secondary"
			>
				<Label>Select your current bot: </Label>

				<Select.Trigger className="w-56">
					<Select.Value className="flex items-center gap-2" />
					<Select.Indicator />
				</Select.Trigger>

				<Select.Popover className="w-(--trigger-width)">
					<ListBox>
						{bots.map(({ name, icon, disabled, disabledReason }) => (
							<ListBox.Item id={name} isDisabled={disabled} key={name} textValue={name}>
								<img alt={`${name} icon`} className="size-5 rounded-full" height={20} src={icon} width={20} />
								<span className="flex flex-col">
									<span>{name}</span>
									{disabledReason && <span className="text-xs text-muted">{disabledReason}</span>}
								</span>
								<ListBox.ItemIndicator />
							</ListBox.Item>
						))}
					</ListBox>
				</Select.Popover>
			</Select>

			<FieldError field={field} />

			{field.state.value === null ? (
				<Description>
					For Polaris imports, you can request a manual import with your JSON data in our{" "}
					<Link className="text-xs underline" href={SUPPORT_SERVER_INVITE} rel="noopener noreferrer" target="_blank">
						support server
					</Link>
					.
				</Description>
			) : null}
		</div>
	);
}
