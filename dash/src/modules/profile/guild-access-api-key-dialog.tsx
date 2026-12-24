import { Button, Checkbox, Modal, Skeleton, toast } from "@heroui/react";
import { useMutation, useMutationState, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { ApiKey } from "@/modules/profile/api-types.ts";
import { invalidateGuildsOfApiKey, setApiKeyGuildAccess, userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { guildAccessStatuses, type GuildAccessWrite, withGuildAccess } from "@/modules/profile/guild-access-state.ts";
import { AdminGuildsError, SectionBoundary } from "@/modules/profile/section.tsx";
import { userAdminGuildsQueryOptions } from "@/modules/session/api.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const SKELETON_ROWS = 4;

function GuildsError() {
	return <AdminGuildsError retryTo="edit this key's guild access" />;
}

export function GuildAccessApiKeyDialog({ apiKey, onClose }: GuildAccessApiKeyDialogProps) {
	return (
		<Modal.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-lg">
					<Modal.CloseTrigger />
					<Modal.Header>
						<Modal.Heading>Edit {apiKey.name} Guild Access</Modal.Heading>
						<p className="text-sm text-muted">Toggle the guilds this API key can access.</p>
					</Modal.Header>
					<Modal.Body>
						<SectionBoundary
							errorComponent={GuildsError}
							fallback={
								<div className="flex flex-col gap-1 px-1">
									{Array.from({ length: SKELETON_ROWS }, (_, row) => (
										// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
										<Skeleton className="h-8 w-full rounded-lg" key={row} />
									))}
								</div>
							}
							resetKey={apiKey.id}
							what="the user's guilds"
						>
							<GuildAccessList apiKey={apiKey} />
						</SectionBoundary>
					</Modal.Body>
					<Modal.Footer>
						<Button onPress={onClose} variant="secondary">
							Close
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}

function GuildAccessList({ apiKey }: { readonly apiKey: ApiKey }) {
	const queryClient = useQueryClient();
	const { data: guilds } = useSuspenseQuery(userAdminGuildsQueryOptions());
	const { queryKey } = userApiKeysQueryOptions();
	const mutationKey = [...queryKey, apiKey.id, "guild-access"];

	// Each checkbox saves on its own, so several requests can run at once, and outlive the dialog. They are read from the
	// cache, which still has them when the dialog is opened again
	const writes = useMutationState({
		filters: { mutationKey, status: "pending" },
		select: (mutation) => mutation.state.variables as GuildAccessWrite,
	});
	const statuses = guildAccessStatuses(apiKey.guildAccess, writes);

	// The hook's callbacks run for every one of them, whether or not the dialog is still open
	const access = useMutation({
		mutationFn: async ({ guildId, hasAccess }: GuildAccessWrite) => setApiKeyGuildAccess(apiKey.id, guildId, hasAccess),
		mutationKey,
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to update guild access")),
		// After a failure too: the API may have saved the change and only its answer been lost
		onSettled: (_, __, { guildId }) => {
			void queryClient.invalidateQueries({ queryKey });
			invalidateGuildsOfApiKey(queryClient, [guildId]);
		},
		onSuccess: async (_, write) => {
			// A list that is still on its way may have been read before this write, and would undo it
			await queryClient.cancelQueries({ queryKey });
			queryClient.setQueryData(queryKey, (keys) => keys && withGuildAccess(keys, apiKey.id, write));
		},
	});

	if (!guilds) {
		return <GuildsError />;
	}

	return (
		<div className="flex max-h-96 flex-col gap-1 overflow-y-auto px-1">
			{guilds.map((guild) => {
				const iconUrl = guildIcon(guild.id, guild.icon, { size: 64 });
				const status = statuses.get(guild.id) ?? "off";

				return (
					<Checkbox
						isDisabled={status === "turningOn" || status === "turningOff"}
						isSelected={status === "on" || status === "turningOn"}
						key={guild.id}
						onChange={(hasAccess) => access.mutate({ guildId: guild.id, hasAccess })}
					>
						<Checkbox.Content>
							<Checkbox.Control>
								<Checkbox.Indicator />
							</Checkbox.Control>
							<span className="flex min-w-0 items-center gap-2">
								{iconUrl ? (
									<ImageWithFallback alt="" className="size-6 rounded-full" height={24} src={iconUrl} width={24} />
								) : (
									<span className="flex size-6 items-center justify-center rounded-full bg-default text-[10px] font-medium">
										{guild.name.charAt(0)}
									</span>
								)}
								<span className="truncate">{guild.name}</span>
							</span>
						</Checkbox.Content>
					</Checkbox>
				);
			})}
		</div>
	);
}

interface GuildAccessApiKeyDialogProps {
	readonly apiKey: ApiKey;
	onClose(): void;
}
