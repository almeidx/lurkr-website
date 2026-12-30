import { Button, Checkbox, Modal, Skeleton, toast } from "@heroui/react";
import {
	type Mutation,
	type MutationKey,
	useMutation,
	useMutationState,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { ApiKey } from "@/modules/profile/api-types.ts";
import { invalidateGuildsOfApiKey, setApiKeyGuildAccess, userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { guildAccessStatus, type GuildAccessWrite, withGuildAccess } from "@/modules/profile/guild-access-state.ts";
import { AdminGuildsError, SectionBoundary } from "@/modules/profile/section.tsx";
import type { UserGuild } from "@/modules/session/api-types.ts";
import { userAdminGuildsQueryOptions } from "@/modules/session/api.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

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
							<GuildAccessList keyId={apiKey.id} />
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

function GuildAccessList({ keyId }: { readonly keyId: string }) {
	const queryClient = useQueryClient();
	const { data: guilds } = useSuspenseQuery(userAdminGuildsQueryOptions());
	const { queryKey } = userApiKeysQueryOptions();
	const mutationKey = [...queryKey, keyId, "guild-access"];

	// Each checkbox saves on its own, so several requests can run at once, and outlive the dialog. The hook's callbacks run
	// for every one of them, whether or not the dialog is still open. Each first drops a list that is still on its way: it
	// may have been read before the write, and would undo it
	const { mutateAsync } = useMutation({
		mutationFn: async ({ guildId, hasAccess }: GuildAccessWrite) => setApiKeyGuildAccess(keyId, guildId, hasAccess),
		mutationKey,
		onError: async (error) => {
			toast.danger(extractErrorMessage(error, "Failed to update guild access"));
			await queryClient.cancelQueries({ queryKey });
		},
		onSettled: (_, __, { guildId }) => invalidateGuildsOfApiKey(queryClient, [guildId]),
		onSuccess: async (_, write) => {
			await queryClient.cancelQueries({ queryKey });
			queryClient.setQueryData(queryKey, (keys) => keys && withGuildAccess(keys, keyId, write));
		},
	});

	async function handleChange(write: GuildAccessWrite) {
		// Asked of the cache: a second press can come before the first has disabled the checkbox
		if (queryClient.isMutating({ mutationKey, predicate: isWriteTo(write.guildId) })) return;

		// `onError` reports a failure
		await mutateAsync(write).catch(() => {});

		// Once for all the writes that ran together, by the last. After a failure too: the API may have saved the change and
		// only its answer been lost
		if (!queryClient.isMutating({ mutationKey })) void queryClient.invalidateQueries({ queryKey });
	}

	if (!guilds) {
		return <GuildsError />;
	}

	return (
		<div className="flex max-h-96 flex-col gap-1 overflow-y-auto px-1">
			{guilds.map((guild) => (
				<GuildAccessCheckbox
					guild={guild}
					key={guild.id}
					keyId={keyId}
					mutationKey={mutationKey}
					onChange={(write) => void handleChange(write)}
				/>
			))}
		</div>
	);
}

/** Reads its own server's access, so that a change to it renders this checkbox and not one for every server. */
function GuildAccessCheckbox({ guild, keyId, mutationKey, onChange }: GuildAccessCheckboxProps) {
	// Both read here, not passed down: a write that is saved leaves the one as it enters the other, and a render with only
	// one of them up to date would show the server without its access
	const { data: isSaved } = useSuspenseQuery({
		...userApiKeysQueryOptions(),
		select: (keys) =>
			keys.find((key) => key.id === keyId)?.guildAccess.some(({ guildId }) => guildId === guild.id) ?? false,
	});
	// Read from the cache, which still has a write that runs when the dialog is opened again
	const [write] = useMutationState({
		filters: { mutationKey, predicate: isWriteTo(guild.id), status: "pending" },
		select: (mutation) => mutation.state.variables as GuildAccessWrite,
	});
	const status = guildAccessStatus(isSaved, write);
	const iconUrl = guildIcon(guild.id, guild.icon, { size: 64 });

	return (
		<Checkbox
			isDisabled={status === "turningOn" || status === "turningOff"}
			isSelected={status === "on" || status === "turningOn"}
			onChange={(hasAccess) => onChange({ guildId: guild.id, hasAccess })}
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
}

function isWriteTo(guildId: Snowflake) {
	return ({ state }: Mutation) => (state.variables as GuildAccessWrite).guildId === guildId;
}

interface GuildAccessCheckboxProps {
	readonly guild: UserGuild;
	readonly keyId: string;
	/** Finds the writes to the key's access among the mutations. */
	readonly mutationKey: MutationKey;
	onChange(write: GuildAccessWrite): void;
}

interface GuildAccessApiKeyDialogProps {
	readonly apiKey: ApiKey;
	onClose(): void;
}
