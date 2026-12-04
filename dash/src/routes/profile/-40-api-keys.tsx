import { Chip, Table, Typography } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { useState } from "react";
import Key from "~icons/gravity-ui/key";
import { ApiKeyPermission, type UserGuildInfo } from "@/lib/guild.ts";
import { CreateApiKeyDialog } from "./-create-api-key-dialog.tsx";
import { DeleteApiKeyDialog } from "./-delete-api-key-dialog.tsx";
import { getUserApiKeys, type GetUserApiKeysResult } from "./-get-user-api-keys.ts";
import { GuildAccessApiKeyDialog } from "./-guild-access-api-key-dialog.tsx";
import { TableRowActions } from "./-table-row-actions.tsx";

const MAX_API_KEYS = 5;
const linkClasses = linkVariants().base();

export function ApiKeys({ guilds, initialKeys }: ApiKeysProps) {
	const [keys, setKeys] = useState<GetUserApiKeysResult["keys"]>(initialKeys);

	const [focusedKeyId, setFocusedKeyId] = useState<string | null>(null);
	const [openDialog, setOpenDialog] = useState<"guild-access" | "delete" | null>(null);

	function fetchKeys() {
		void getUserApiKeys().then(setKeys, (error: unknown) => console.error("Failed to refresh API keys", error));
	}

	function handleOpenDialog(keyId: string, dialog: "guild-access" | "delete") {
		setFocusedKeyId(keyId);
		setOpenDialog(dialog);
	}

	function handleCloseDialog(open: boolean) {
		if (!open) {
			setOpenDialog(null);
			setFocusedKeyId(null);
		}
	}

	const focusedKey = keys.find((key) => key.id === focusedKeyId);

	return (
		<>
			<div className="space-y-2">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2">
						<Key className="size-5 text-muted" />
						<Typography render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>} type="h5">
							API Keys
						</Typography>
					</div>
					{keys.length < MAX_API_KEYS ? <CreateApiKeyDialog revalidateApiKeys={fetchKeys} /> : null}
				</div>

				<p className="text-sm text-muted">
					Overview of all registered API keys. Learn more about the API{" "}
					{/* oxlint-disable-next-line jsx-a11y/anchor-ambiguous-text -- the sentence around it gives the context */}
					<a className={linkClasses} href="/docs/api">
						here
					</a>
					.
				</p>
			</div>

			<Table>
				<Table.ScrollContainer>
					<Table.Content aria-label="API Keys">
						<Table.Header>
							<Table.Column isRowHeader>Name</Table.Column>
							<Table.Column>Permission</Table.Column>
							<Table.Column className="hidden xs:table-cell">Guilds</Table.Column>
							<Table.Column className="hidden md:table-cell">Created</Table.Column>
							<Table.Column className="hidden md:table-cell">Expires</Table.Column>
							<Table.Column className="hidden sm:table-cell">Last Used</Table.Column>
							<Table.Column className="text-right">Actions</Table.Column>
						</Table.Header>
						<Table.Body>
							{keys.map((item) => (
								<Table.Row key={item.id}>
									<Table.Cell className="font-medium">{item.name}</Table.Cell>
									<Table.Cell>
										<Chip
											color={item.permission === ApiKeyPermission.Read ? "success" : "warning"}
											size="sm"
											variant="soft"
										>
											{item.permission === ApiKeyPermission.Read ? "Read" : "Read/Write"}
										</Chip>
									</Table.Cell>
									<Table.Cell className="hidden xs:table-cell">{item.guildAccess.length}</Table.Cell>
									<Table.Cell className="hidden md:table-cell">
										<span suppressHydrationWarning>{new Date(item.createdAt).toLocaleDateString()}</span>
									</Table.Cell>
									<Table.Cell className="hidden md:table-cell">
										<span suppressHydrationWarning>
											{item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : "Never"}
										</span>
									</Table.Cell>
									<Table.Cell className="hidden sm:table-cell">
										<span suppressHydrationWarning>
											{item.lastUsedAt ? new Date(item.lastUsedAt).toLocaleDateString() : "Never"}
										</span>
									</Table.Cell>
									<Table.Cell className="text-right">
										<TableRowActions
											openDeleteDialog={() => handleOpenDialog(item.id, "delete")}
											openGuildAccessDialog={() => handleOpenDialog(item.id, "guild-access")}
										/>
									</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table.Content>
				</Table.ScrollContainer>
			</Table>

			{focusedKey && openDialog === "guild-access" && (
				<GuildAccessApiKeyDialog
					guildAccess={focusedKey.guildAccess}
					guilds={guilds}
					keyId={focusedKey.id}
					keyName={focusedKey.name}
					onDirtyClose={fetchKeys}
					onOpenChange={handleCloseDialog}
					open
				/>
			)}

			{focusedKey && openDialog === "delete" && (
				<DeleteApiKeyDialog
					keyId={focusedKey.id}
					keyName={focusedKey.name}
					onDeleted={fetchKeys}
					onOpenChange={handleCloseDialog}
					open
				/>
			)}
		</>
	);
}

interface ApiKeysProps {
	guilds: UserGuildInfo[] | null;
	initialKeys: GetUserApiKeysResult["keys"];
}
