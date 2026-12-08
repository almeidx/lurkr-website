import type { AnyFieldApi } from "@tanstack/react-form";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Text } from "@/components/dashboard/Text.tsx";
import { ExternalLink } from "@/components/ExternalLink.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import { TOPGG_URL } from "@/shared-links.ts";

export function VoteBoost({ field }: { readonly field: AnyFieldApi }) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-4">
				<Text
					docsPath="/guides/setting-up-leveling-multipliers#toggling-vote-boosting-leveling"
					htmlFor="voteBoostedXp"
					tooltip="Users that vote for Lurkr on top.gg will gain 20% more experience."
				>
					<span className="whitespace-normal">
						Allow users that vote for Lurkr on{" "}
						<ExternalLink
							className="transition-colors hover:text-blurple"
							href={`${TOPGG_URL}&utm_campaign=multipliers`}
						>
							top.gg
						</ExternalLink>{" "}
						to gain 20% more experience?{" "}
					</span>
				</Text>

				<Toggle
					{...fieldAria(field)}
					checked={field.state.value === true}
					id="voteBoostedXp"
					onBlur={field.handleBlur}
					onChange={field.handleChange}
				/>
			</div>

			<FieldError field={field} />
		</div>
	);
}
