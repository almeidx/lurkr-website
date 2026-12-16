import { Description, Label, ListBox, Select } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import type { AnyFieldApi } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { LeaderboardVisibility } from "@/modules/dashboard/api-types.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

export function EditLeaderboardVisibility({ field, guildId, nsfw }: EditLeaderboardVisibilityProps) {
	const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid } = fieldAria(field);

	return (
		<div className="flex flex-col gap-2">
			<Select
				aria-describedby={ariaDescribedBy}
				isInvalid={ariaInvalid}
				onBlur={field.handleBlur}
				onChange={(key) => {
					if (key) field.handleChange(key);
				}}
				value={field.state.value}
				variant="secondary"
			>
				<Label>
					Choose the visibility for the{" "}
					<Link
						className={linkVariants().base({ className: "underline" })}
						params={{ entry: guildId }}
						rel="noopener noreferrer"
						target="_blank"
						to="/levels/$entry"
					>
						web leaderboard
					</Link>
					:
				</Label>

				<Select.Trigger className="w-56">
					<Select.Value />
					<Select.Indicator />
				</Select.Trigger>

				<Select.Popover>
					<ListBox>
						<ListBox.Item id={LeaderboardVisibility.Public} isDisabled={nsfw} textValue="Public">
							Public
							<ListBox.ItemIndicator />
						</ListBox.Item>
						<ListBox.Item id={LeaderboardVisibility.MembersOnly} textValue="Members-only">
							Members-only
							<ListBox.ItemIndicator />
						</ListBox.Item>
						<ListBox.Item id={LeaderboardVisibility.ManagersOnly} textValue="Managers-only">
							Managers-only
							<ListBox.ItemIndicator />
						</ListBox.Item>
					</ListBox>
				</Select.Popover>
			</Select>

			<FieldError field={field} />

			<Description>{getSubtitle(field.state.value)}</Description>

			{nsfw ? (
				<Description>
					This server is flagged as age-restricted (NSFW) by Discord, so its web leaderboard cannot be public.
				</Description>
			) : null}
		</div>
	);
}

function getSubtitle(visibility: LeaderboardVisibility) {
	switch (visibility) {
		case LeaderboardVisibility.Public:
			return "Anyone can see it, including non-members and search engines.";
		case LeaderboardVisibility.MembersOnly:
			return "Only logged-in members of this server can see it. This is the default setting.";
		case LeaderboardVisibility.ManagersOnly:
			return "Only people with Manage Messages, Manage Server, or Administrator permissions can see it.";
	}
}

interface EditLeaderboardVisibilityProps {
	readonly field: AnyFieldApi;
	readonly guildId: Snowflake;
	readonly nsfw: boolean;
}
