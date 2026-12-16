import type { AnyFieldApi } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { is } from "valibot";
import Check from "~icons/material-symbols/check";
import Close from "~icons/material-symbols/close";
import { DocsBubble } from "@/components/docs-bubble.tsx";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import { useDebouncedValue } from "@/lib/use-debounced-value.ts";
import { vanityAvailabilityQueryOptions } from "@/modules/dashboard/leveling/api.ts";
import { MAX_VANITY_LENGTH, MIN_VANITY_LENGTH, vanitySchema } from "@/modules/leaderboard/vanity.ts";

const CHECK_DELAY = 500;

export function LeaderboardVanity({ field, savedVanity }: LeaderboardVanityProps) {
	const vanity: string = field.state.value;
	const debouncedVanity = useDebouncedValue(vanity, CHECK_DELAY);
	// The guild's own vanity is never taken by another one
	const isChecked = debouncedVanity !== (savedVanity ?? "") && is(vanitySchema, debouncedVanity);

	const { data: available } = useQuery({ ...vanityAvailabilityQueryOptions(debouncedVanity), enabled: isChecked });
	// Nothing is said about a vanity still being typed, nor about one that isn't checked
	const shownAvailable = isChecked && debouncedVanity === vanity ? available : undefined;

	return (
		<>
			<div className="mt-2 flex items-center">
				<Label htmlFor={field.name} sub={`Between ${MIN_VANITY_LENGTH}-${MAX_VANITY_LENGTH} alphanumeric characters`}>
					Set a vanity for your server's leaderboard URL…
				</Label>

				<DocsBubble
					path="/guides/setting-a-leaderboard-vanity-url"
					tooltip="A vanity that can be used to access your servers web leaderboard, instead of the standard server ID"
				/>
			</div>

			<div className="flex flex-col gap-2">
				<div className="flex flex-col gap-4 xl:flex-row xl:items-center">
					<Input
						{...fieldAria(field)}
						className="w-full max-w-96"
						id={field.name}
						onBlur={field.handleBlur}
						onChange={(value) => field.handleChange(value.toLowerCase())}
						placeholder="Enter a vanity URL…"
						value={vanity}
					/>

					{shownAvailable ? (
						<Check className="text-success-soft-foreground" />
					) : shownAvailable === false ? (
						<div className="text-danger-soft-foreground">
							<Close />
							<p>This vanity URL is already taken.</p>
						</div>
					) : null}
				</div>

				<FieldError field={field} />
			</div>
		</>
	);
}

interface LeaderboardVanityProps {
	readonly field: AnyFieldApi;
	/** The vanity the guild has, as saved. */
	readonly savedVanity: string | null;
}
