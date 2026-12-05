import { toast } from "@heroui/react";
import { useRouter } from "@tanstack/react-router";
import { Confirmation } from "@/components/Confirmation.tsx";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { resetGuildData } from "./-actions.ts";

export function ResetGuildData({ guildId }: { readonly guildId: Snowflake }) {
	const router = useRouter();

	async function handleResetAllConfirm() {
		try {
			const result = await resetGuildData({ data: guildId });

			if (result.ok) {
				await router.invalidate();
				toast.success("Server data reset");
			} else {
				toast.danger("Failed to reset server data", { description: result.error });
			}
		} catch (error) {
			toast.danger(extractErrorMessage(error, "Failed to reset server data."));
		}
	}

	return (
		<Confirmation buttonText="Reset All" onConfirm={handleResetAllConfirm} variant="danger">
			Are you sure you want to delete all of your server settings, leveling leaderboard, member counts insights, and
			milestones? <span className="font-bold text-danger-soft-foreground">This action is irreversible.</span>
		</Confirmation>
	);
}
