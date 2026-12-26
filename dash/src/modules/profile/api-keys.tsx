import { Table } from "@heroui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useReducer } from "react";
import { ApiKeyPermissionChip } from "@/modules/profile/api-key-permission.tsx";
import { initialRowActionState, rowActionReducer } from "@/modules/profile/api-key-row-actions-state.ts";
import { ApiKeyRowActions } from "@/modules/profile/api-key-row-actions.tsx";
import { ApiKeysHeader, ApiKeysSkeleton } from "@/modules/profile/api-keys-skeleton.tsx";
import { userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { CreateApiKeyDialog } from "@/modules/profile/create-api-key-dialog.tsx";
import { DeleteApiKeyDialog } from "@/modules/profile/delete-api-key-dialog.tsx";
import { GuildAccessApiKeyDialog } from "@/modules/profile/guild-access-api-key-dialog.tsx";
import { MAX_API_KEYS } from "@/modules/profile/limits.ts";
import { SectionBoundary, SectionError } from "@/modules/profile/section.tsx";

export function ApiKeys() {
	return (
		<SectionBoundary
			errorComponent={ApiKeysError}
			fallback={<ApiKeysSkeleton />}
			resetKey="api-keys"
			what="the user's API keys"
		>
			<ApiKeysTable />
		</SectionBoundary>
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

function ApiKeysTable() {
	const { data: keys } = useSuspenseQuery(userApiKeysQueryOptions());
	const [rowAction, dispatch] = useReducer(rowActionReducer, initialRowActionState);

	const actionKey = rowAction.status === "idle" ? undefined : keys.find((key) => key.id === rowAction.keyId);
	if (rowAction.status !== "idle" && !actionKey) dispatch({ type: "key-left" });

	const dialog = rowAction.status === "dialog" ? rowAction : null;

	function closeDialog() {
		if (dialog) dispatch({ dialog, type: "dialog-closed" });
	}

	return (
		<>
			<ApiKeysHeader action={<CreateApiKeyDialog canCreate={keys.length < MAX_API_KEYS} />} />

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
										<ApiKeyPermissionChip permission={item.permission} />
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
										<ApiKeyRowActions
											onAction={(action) => dispatch({ action, keyId: item.id, type: "action-chosen" })}
											onMenuClosed={() => dispatch({ keyId: item.id, type: "menu-closed" })}
											onMenuOpened={() => dispatch({ type: "menu-opened" })}
										/>
									</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table.Content>
				</Table.ScrollContainer>
			</Table>

			{actionKey && dialog?.action === "guild-access" && (
				<GuildAccessApiKeyDialog apiKey={actionKey} onClose={closeDialog} />
			)}

			{actionKey && dialog?.action === "delete" && <DeleteApiKeyDialog apiKey={actionKey} onClose={closeDialog} />}
		</>
	);
}
