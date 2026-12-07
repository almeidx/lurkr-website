import type { AnyFieldApi } from "@tanstack/react-form";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { isHTTPError } from "ky";
import { useEffect, useState } from "react";
import { is } from "valibot";
import Check from "~icons/material-symbols/check";
import Close from "~icons/material-symbols/close";
import { fieldAria, FieldError } from "@/components/dashboard/FieldError.tsx";
import { Input } from "@/components/dashboard/Input.tsx";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import { vanitySchema } from "@/utils/schemas.ts";

const CHECK_DELAY = 500;

/** Whether `vanity` is free to take. The API refusing to answer reads as taken. */
function vanityAvailabilityQueryOptions(vanity: string) {
	return queryOptions({
		queryFn: async ({ signal }) => {
			try {
				const { available } = await api
					.get("vanity/check", { searchParams: { vanity }, signal })
					.json<{ available: boolean }>();
				return available;
			} catch (error) {
				if (!isHTTPError(error)) {
					throw error;
				}

				return false;
			}
		},
		queryKey: queryKeys.vanityAvailability(vanity),
	});
}

/** `value`, once it has stayed the same for `delay` milliseconds. */
function useDebouncedValue<Value>(value: Value, delay: number) {
	const [debounced, setDebounced] = useState(value);

	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(value), delay);
		return () => clearTimeout(timeout);
	}, [value, delay]);

	return debounced;
}

export function LeaderboardVanity({ field, savedVanity }: LeaderboardVanityProps) {
	const vanity: string = field.state.value;
	const debouncedVanity = useDebouncedValue(vanity, CHECK_DELAY);
	// The guild's own vanity is never taken by another one
	const isChecked = debouncedVanity !== (savedVanity ?? "") && is(vanitySchema, debouncedVanity);

	const { data: available } = useQuery({ ...vanityAvailabilityQueryOptions(debouncedVanity), enabled: isChecked });
	// Nothing is said about a vanity still being typed, nor about one that isn't checked
	const shownAvailable = isChecked && debouncedVanity === vanity ? available : undefined;

	return (
		<div className="flex flex-col gap-2">
			<div className="flex flex-col gap-4 xl:flex-row xl:items-center">
				<Input
					{...fieldAria(field)}
					className="w-full max-w-96"
					id="vanity"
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
	);
}

interface LeaderboardVanityProps {
	readonly field: AnyFieldApi;
	/** The vanity the guild has, as saved. */
	readonly savedVanity: string | null;
}
