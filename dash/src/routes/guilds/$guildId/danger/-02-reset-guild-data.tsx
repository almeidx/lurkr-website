import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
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
				toast.error("Failed to reset server data", { description: result.error });
			}
		} catch (error) {
			toast.error(extractErrorMessage(error, "Failed to reset server data."));
		}
	}

	return (
		<Confirmation buttonText="Reset All" onConfirm={handleResetAllConfirm} variant="danger">
			Are you sure you want to delete all of your server settings, leveling leaderboard, member counts insights, and
			milestones? <span className="font-bold text-danger-soft-foreground">This action is irreversible.</span>
		</Confirmation>
	);
}
