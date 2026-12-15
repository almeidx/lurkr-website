import { Alert, Surface, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Text } from "@/components/dashboard/Text.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import { queryKeys } from "@/lib/query-keys.ts";
import { patchGuildSettings } from "@/routes/guilds/$guildId/-settings.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { countFormat } from "./-format.ts";
import { type GuildMemberCountsPage, guildMemberCountsQueryOptions } from "./-member-counts.ts";

const TOGGLE_ID = "storeCounts";

/** The switch for member count tracking, saved as it is flipped, and the reason Lurkr is not recording, if any. */
export function Tracking({ guildId, memberCounts: { minMemberCount, tracking } }: TrackingProps) {
	const queryClient = useQueryClient();
	const save = useMutation({
		mutationFn: async (storeCounts: boolean) => patchGuildSettings({ data: { guildId, settings: { storeCounts } } }),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to save member count tracking.")),
		onSuccess: async (result, storeCounts) => {
			if (!result.ok) {
				toast.danger("Failed to save member count tracking", { description: result.error });
				return;
			}

			// What the save made of page 1's `tracking`, which stands if reading the counts again fails
			queryClient.setQueryData(
				guildMemberCountsQueryOptions(guildId, 1).queryKey,
				(page): GuildMemberCountsPage | undefined =>
					page && {
						...page,
						tracking: storeCounts
							? page.memberCount >= page.minMemberCount
								? "OK"
								: "NOT_ENOUGH_MEMBERS"
							: "DISABLED",
					},
			);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.guildMemberCounts(guildId) }),
				queryClient.invalidateQueries({ queryKey: queryKeys.guildSettings(guildId) }),
				queryClient.invalidateQueries({ queryKey: queryKeys.guildOverview(guildId) }),
			]);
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
