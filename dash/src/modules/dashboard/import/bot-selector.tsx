import { Description, Label, Link, Radio, RadioGroup } from "@heroui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import amariIcon from "@/assets/bots/amari.webp";
import mee6Icon from "@/assets/bots/mee6.svg";
import polarisIcon from "@/assets/bots/polaris.svg";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import { LevelingImportBot } from "@/modules/dashboard/import/api-types.ts";

interface BotEntry {
	icon: string;
	label: string;
	name: LevelingImportBot;
	disabledReason?: string;
}

const bots: BotEntry[] = [
	{ icon: mee6Icon, label: "MEE6", name: LevelingImportBot.Mee6 },
	{ disabledReason: "Amari's API has been taken down", icon: amariIcon, label: "Amari", name: LevelingImportBot.Amari },
	{
		disabledReason: "Polaris' API has been retired",
		icon: polarisIcon,
		label: "Polaris",
		name: LevelingImportBot.Polaris,
	},
];

export function BotSelector({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-3">
			<RadioGroup
				aria-describedby={fieldAria(field)["aria-describedby"]}
				isInvalid={!field.state.meta.isValid}
				name={field.name}
				onBlur={field.handleBlur}
				onChange={field.handleChange}
				value={field.state.value}
			>
				<Label>Select your current bot</Label>

				<div className="mt-2 grid gap-2 lg:grid-cols-3">
					{bots.map(({ disabledReason, icon, label, name }) => (
						<Radio
							className="mt-0 w-full justify-center rounded-field bg-field px-4 py-3 ring-1 ring-field-border ring-inset data-[disabled=true]:bg-transparent data-[disabled=true]:text-muted data-[disabled=true]:ring-separator data-[disabled=true]:[--disabled-opacity:1] data-[selected=true]:ring-[3px] data-[selected=true]:ring-accent data-[disabled=true]:[&_img]:opacity-60 data-[disabled=true]:[&_img]:grayscale"
							isDisabled={disabledReason !== undefined}
							key={name}
							value={name}
						>
							<Radio.Content className="w-full items-center gap-3">
								<img alt="" className="size-9 shrink-0 rounded-full" height={36} src={icon} width={36} />
								<span className="flex min-w-0 flex-1 flex-col">
									<span className="text-base font-bold">{label}</span>
									{disabledReason ? <span className="text-sm">{disabledReason}</span> : null}
								</span>
								<Radio.Control>
									<Radio.Indicator />
								</Radio.Control>
							</Radio.Content>
						</Radio>
					))}
				</div>
			</RadioGroup>

			<FieldError field={field} />

			<Description>
				For Polaris imports, you can request a manual import with your JSON data in our{" "}
				<Link className="text-xs underline" href={SUPPORT_SERVER_INVITE} rel="noopener noreferrer" target="_blank">
					support server
				</Link>
				.
			</Description>
		</div>
	);
}
