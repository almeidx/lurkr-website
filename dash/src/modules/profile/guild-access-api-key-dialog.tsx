import { Button, Checkbox, Modal, Skeleton, toast } from "@heroui/react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { queryKeys } from "@/lib/query-keys.ts";
import type { ApiKey } from "@/modules/profile/api-types.ts";
import { setApiKeyGuildAccess, userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { AdminGuildsError, SectionBoundary } from "@/modules/profile/section.tsx";
import { userAdminGuildsQueryOptions } from "@/modules/session/api.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const SKELETON_ROWS = 4;

function GuildsError() {
	return <AdminGuildsError retryTo="edit this key's guild access" />;
}

export function GuildAccessApiKeyDialog({ apiKey, onClose }: GuildAccessApiKeyDialogProps) {
	const queryClient = useQueryClient();
	const dirtyRef = useRef(false);

	function handleClose() {
		// The table counts each key's guilds
		if (dirtyRef.current) {
			void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
		}

		onClose();
	}

	return (
		<Modal.Backdrop isOpen onOpenChange={(open) => !open && handleClose()}>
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
							<GuildAccessList
								apiKey={apiKey}
								onChanged={() => {
									dirtyRef.current = true;
								}}
							/>
						</SectionBoundary>
					</Modal.Body>
					<Modal.Footer>
						<Button onPress={handleClose} variant="secondary">
							Close
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}

function GuildAccessList({ apiKey, onChanged }: GuildAccessListProps) {
	const queryClient = useQueryClient();
	const { data: guilds } = useSuspenseQuery(userAdminGuildsQueryOptions());
	const [enabledGuilds, setEnabledGuilds] = useState(() => new Set(apiKey.guildAccess.map((ga) => ga.guildId)));
	const [pendingGuilds, setPendingGuilds] = useState<Set<Snowflake>>(() => new Set());

	function setEnabled(guildId: Snowflake, enabled: boolean) {
		setEnabledGuilds((prev) => {
			const next = new Set(prev);
			if (enabled) next.add(guildId);
			else next.delete(guildId);
			return next;
		});
	}

	// Each checkbox saves on its own, so several requests can run at once: the hook's callbacks run for every one of them
	const access = useMutation({
		mutationFn: async ({ checked, guildId }: { checked: boolean; guildId: Snowflake }) =>
			setApiKeyGuildAccess(apiKey.id, guildId, checked),
		onError: (error, { checked, guildId }) => {
			setEnabled(guildId, !checked);
			toast.danger(extractErrorMessage(error, "Failed to update guild access"));
		},
		onMutate: ({ checked, guildId }) => {
			setPendingGuilds((prev) => new Set(prev).add(guildId));
			setEnabled(guildId, checked);
		},
		onSettled: (_, __, { guildId }) => {
			setPendingGuilds((prev) => {
				const next = new Set(prev);
				next.delete(guildId);
				return next;
			});
		},
		onSuccess: (_, { guildId }) => {
			onChanged();
			// The guild's dashboard lists the keys with access to it
			void queryClient.invalidateQueries({ queryKey: queryKeys.guild(guildId) });
		},
	});

	if (!guilds) {
		return <GuildsError />;
	}

	return (
		<div className="flex max-h-96 flex-col gap-1 overflow-y-auto px-1">
			{guilds.map((guild) => {
				const iconUrl = guildIcon(guild.id, guild.icon, { size: 64 });

				return (
					<Checkbox
						isDisabled={pendingGuilds.has(guild.id)}
						isSelected={enabledGuilds.has(guild.id)}
						key={guild.id}
						onChange={(checked) => access.mutate({ checked, guildId: guild.id })}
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

interface GuildAccessListProps {
	readonly apiKey: ApiKey;
	onChanged(): void;
}
