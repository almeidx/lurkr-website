import { Alert, Surface, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Text } from "@/components/form/text.tsx";
import { Toggle } from "@/components/form/toggle.tsx";
import { queryKeys } from "@/lib/query-keys.ts";
import { patchGuildSettings } from "@/modules/dashboard/api.ts";
import { countFormat } from "@/modules/dashboard/growth/format.ts";
import type { GuildMemberCountsPage } from "@/modules/dashboard/growth/member-counts.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const TOGGLE_ID = "storeCounts";

/** The switch for member count tracking, saved as it is flipped, and the reason Lurkr is not recording, if any. */
export function Tracking({ guildId, memberCounts: { minMemberCount, tracking } }: TrackingProps) {
	const queryClient = useQueryClient();
	const save = useMutation({
		mutationFn: async (storeCounts: boolean) => patchGuildSettings({ data: { guildId, settings: { storeCounts } } }),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to save member count tracking.")),
		onSuccess: async (result) => {
			if (!result.ok) {
				toast.danger("Failed to save member count tracking", { description: result.error });
				return;
			}

			const memberCounts = queryKeys.guildMemberCounts(guildId);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: memberCounts }),
				queryClient.invalidateQueries({ queryKey: queryKeys.guildSettings(guildId) }),
				queryClient.invalidateQueries({ queryKey: queryKeys.guildOverview(guildId) }),
			]);

			// A page 1 that could not be read again still holds the setting from before the save
			if (queryClient.getQueryState(queryKeys.guildMemberCountsPage(guildId, 1))?.status === "error") {
				await queryClient.resetQueries({ queryKey: memberCounts });
			}
		},
	});

	return (
		<>
			<Surface className="flex w-fit items-center gap-4 rounded-2xl px-4 py-2">
				<Text
					docsPath="/utility-commands/member-graph#description"
					htmlFor={TOGGLE_ID}
					tooltip="Lurkr records your server's member count every day while this is on. The counts power this page and commands like /membergraph, /growthchange and /predict."
				>
					Member count tracking
				</Text>

				<Toggle
					checked={save.isPending ? save.variables : tracking !== "DISABLED"}
					id={TOGGLE_ID}
					onChange={(checked) => save.mutate(checked)}
					readOnly={save.isPending}
				/>
			</Surface>

			{tracking === "DISABLED" && (
				<TrackingNotice title="Member count tracking is off">
					Lurkr only records this server's member count while tracking is on.
				</TrackingNotice>
			)}

			{tracking === "NOT_ENOUGH_MEMBERS" && (
				<TrackingNotice title="This server is too small to track">
					Lurkr records the member count of servers with at least {countFormat.format(minMemberCount)} members. Tracking
					starts once this server reaches it.
				</TrackingNotice>
			)}
		</>
	);
}

function TrackingNotice({ children, title }: TrackingNoticeProps) {
	return (
		<Alert status="warning">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>{title}</Alert.Title>
				<Alert.Description>{children}</Alert.Description>
			</Alert.Content>
		</Alert>
	);
}

interface TrackingProps {
	readonly guildId: string;
	readonly memberCounts: GuildMemberCountsPage;
}

interface TrackingNoticeProps {
	readonly children: ReactNode;
	readonly title: string;
}
