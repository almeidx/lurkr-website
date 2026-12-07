import { Chip, Skeleton, Table } from "@heroui/react";
import { linkVariants, typographyVariants } from "@heroui/styles";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CatchBoundary } from "@tanstack/react-router";
import { type ReactNode, Suspense, useState } from "react";
import Key from "~icons/gravity-ui/key";
import { ApiKeyPermission } from "@/lib/guild.ts";
import { CreateApiKeyDialog } from "./-create-api-key-dialog.tsx";
import { DeleteApiKeyDialog } from "./-delete-api-key-dialog.tsx";
import { GuildAccessApiKeyDialog } from "./-guild-access-api-key-dialog.tsx";
import { userApiKeysQueryOptions } from "./-queries.ts";
import { SectionError } from "./-section-error.tsx";
import { TableRowActions } from "./-table-row-actions.tsx";

const MAX_API_KEYS = 5;
// The table's header and two keys
const SKELETON_ROWS = 3;
const linkClasses = linkVariants().base();

export function ApiKeys() {
	return (
		<CatchBoundary
			errorComponent={ApiKeysError}
			getResetKey={() => "api-keys"}
			onCatch={(error) => console.error("Failed to fetch the user's API keys", error)}
		>
			<Suspense fallback={<ApiKeysSkeleton />}>
				<ApiKeysTable />
			</Suspense>
		</CatchBoundary>
	);
}

function ApiKeysError() {
	return (
		<SectionError
			description="This does not affect your existing keys. Refresh the page to try again."
			title="Your API keys could not be loaded"
		/>
	);
}

export function ApiKeysSkeleton() {
	return (
		<ApiKeysLayout action={<Skeleton className="h-8 w-32 rounded-full" />}>
			<div className="space-y-2">
				{Array.from({ length: SKELETON_ROWS }, (_, row) => (
					// oxlint-disable-next-line react/no-array-index-key -- a fixed list of placeholders
					<Skeleton className="h-10 w-full rounded-xl" key={row} />
				))}
			</div>
		</ApiKeysLayout>
	);
}

function ApiKeysTable() {
	const queryClient = useQueryClient();

	function revalidateApiKeys() {
		void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
	}

	const { data: keys } = useSuspenseQuery(userApiKeysQueryOptions());
	const [focusedKeyId, setFocusedKeyId] = useState<string | null>(null);
	const [openDialog, setOpenDialog] = useState<"guild-access" | "delete" | null>(null);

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
		<ApiKeysLayout
			action={keys.length < MAX_API_KEYS ? <CreateApiKeyDialog revalidateApiKeys={revalidateApiKeys} /> : null}
		>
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
					keyId={focusedKey.id}
					keyName={focusedKey.name}
					onOpenChange={handleCloseDialog}
					open
				/>
			)}

			{focusedKey && openDialog === "delete" && (
				<DeleteApiKeyDialog keyId={focusedKey.id} keyName={focusedKey.name} onOpenChange={handleCloseDialog} open />
			)}
		</ApiKeysLayout>
	);
}

function ApiKeysLayout({ action, children }: { readonly action: ReactNode; readonly children: ReactNode }) {
	return (
		<>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<div className="flex items-center gap-2">
						<Key className="size-5 text-muted" />
						<h3 className={typographyVariants({ type: "h5" }).base()}>API Keys</h3>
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
				{action}
			</div>

			{children}
		</>
	);
}
