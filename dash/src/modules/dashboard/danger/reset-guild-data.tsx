import { toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Confirmation } from "@/components/confirmation.tsx";
import { queryKeys } from "@/lib/query-keys.ts";
import { resetGuildData } from "@/modules/dashboard/danger/api.ts";
import { invalidateLeaderboards } from "@/modules/leaderboard/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export function ResetGuildData({ guildId }: { readonly guildId: Snowflake }) {
	const queryClient = useQueryClient();
	const reset = useMutation({
		mutationFn: async () => resetGuildData({ data: guildId }),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to reset server data.")),
		onSuccess: async (result) => {
			if (!result.ok) {
				toast.danger("Failed to reset server data", { description: result.error });
				return;
			}

			// Everything cached about the guild described the data that is gone, its leaderboard included: that one is
			// keyed by the guild's id or its vanity, so every leaderboard is marked stale
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.guild(guildId) }),
				invalidateLeaderboards(queryClient),
			]);
			toast.success("Server data reset");
		},
	});

	return (
		<Confirmation buttonText="Reset All" isPending={reset.isPending} onConfirm={() => reset.mutate()} variant="danger">
			Are you sure you want to delete all of your server settings, leveling leaderboard, member counts insights, and
			milestones? <span className="font-bold text-danger-soft-foreground">This action is irreversible.</span>
		</Confirmation>
	);
}
