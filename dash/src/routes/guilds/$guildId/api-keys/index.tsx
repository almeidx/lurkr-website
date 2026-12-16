import { Button, Chip, Skeleton, Table } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { pageHead } from "@/lib/head.ts";
import { prefetch } from "@/lib/query-client.ts";
import { type GuildApiKey, guildApiKeysQueryOptions } from "@/modules/dashboard/api-keys/api.ts";
import { RevokeApiKeyDialog } from "@/modules/dashboard/api-keys/revoke-api-key-dialog.tsx";
import { ApiKeyPermission } from "@/modules/dashboard/api-types.ts";
import { DashboardPage } from "@/modules/dashboard/dashboard-page.tsx";
import { Section } from "@/modules/dashboard/section.tsx";
import { GuildError } from "@/modules/dashboard/unknown-guild.tsx";
import { currentUserQueryOptions } from "@/modules/session/queries.ts";

const linkClasses = linkVariants().base();

const SKELETON_ROWS = [0, 1, 2];

export const Route = createFileRoute("/guilds/$guildId/api-keys/")({
	component: ApiKeys,
	errorComponent: GuildError,
	head: () => pageHead({ description: "Review and revoke the API keys with access to your server", title: "API Keys" }),
	loader: ({ context, params }) => {
		prefetch(context.queryClient, currentUserQueryOptions());
		prefetch(context.queryClient, guildApiKeysQueryOptions(params.guildId));
	},
	pendingComponent: ApiKeysPending,
});

function ApiKeys() {
	const { guildId } = Route.useParams();
	const { data: user } = useSuspenseQuery(currentUserQueryOptions());
	const {
		data: { keys },
	} = useSuspenseQuery(guildApiKeysQueryOptions(guildId));
	const [revokingKey, setRevokingKey] = useState<GuildApiKey | null>(null);

	return (
		<>
			<ApiKeysPage>
				{keys.length ? (
					<Table>
						<Table.ScrollContainer>
							<Table.Content aria-label="API keys with access to this server">
								<Table.Header>
									<Table.Column isRowHeader>Name</Table.Column>
									<Table.Column>Permission</Table.Column>
									<Table.Column className="hidden xs:table-cell">Owner</Table.Column>
									<Table.Column className="hidden md:table-cell">Access Granted</Table.Column>
									<Table.Column className="hidden sm:table-cell">Last Used</Table.Column>
									<Table.Column className="text-right">Actions</Table.Column>
								</Table.Header>
								<Table.Body>
									{keys.map((key) => (
										<Table.Row key={key.id}>
											<Table.Cell className="font-medium">{key.name}</Table.Cell>
											<Table.Cell>
												<Chip
													color={key.permission === ApiKeyPermission.Read ? "success" : "warning"}
													size="sm"
													variant="soft"
												>
													{key.permission === ApiKeyPermission.Read ? "Read" : "Read/Write"}
												</Chip>
											</Table.Cell>
											<Table.Cell className="hidden xs:table-cell">
												{key.userId === user?.id ? "You" : <span className="font-mono text-sm">{key.userId}</span>}
											</Table.Cell>
											<Table.Cell className="hidden md:table-cell">
												<span suppressHydrationWarning>{new Date(key.accessGrantedAt).toLocaleDateString()}</span>
											</Table.Cell>
											<Table.Cell className="hidden sm:table-cell">
												<span suppressHydrationWarning>
													{key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleDateString() : "Never"}
												</span>
											</Table.Cell>
											<Table.Cell className="text-right">
												<Button
													aria-label={`Revoke access for ${key.name}`}
													className="-mr-2 size-8 min-w-0 p-0"
													onPress={() => setRevokingKey(key)}
													variant="ghost"
												>
													<TrashBin className="size-4 text-danger-soft-foreground" />
												</Button>
											</Table.Cell>
										</Table.Row>
									))}
								</Table.Body>
							</Table.Content>
						</Table.ScrollContainer>
					</Table>
				) : (
					<p className="text-sm">No API keys have access to this server.</p>
				)}
			</ApiKeysPage>

			{revokingKey && (
				<RevokeApiKeyDialog
					apiKey={revokingKey}
					guildId={guildId}
					onOpenChange={(open) => {
						// A revoke that finishes after its dialog was cancelled must not close another key's dialog
						if (!open) setRevokingKey((current) => (current === revokingKey ? null : current));
					}}
				/>
			)}
		</>
	);
}

function ApiKeysPending() {
	return (
		<ApiKeysPage>
			<div aria-busy className="flex flex-col gap-3">
				{SKELETON_ROWS.map((row) => (
					<Skeleton className="h-10 w-full rounded-xl" key={row} />
				))}
			</div>
		</ApiKeysPage>
	);
}

/** The page around the list of keys, which needs no data. */
function ApiKeysPage({ children }: { readonly children: ReactNode }) {
	return (
		<DashboardPage
			description="API keys that were granted access to this server. Revoking a key's access does not delete the key."
			title="API Keys"
		>
			<div className="mb-12 flex flex-col gap-4">
				<Section>
					<p className="text-sm text-muted">
						The server owner and administrators can grant their API keys access to this server from their{" "}
						<Link className={linkClasses} to="/profile">
							profile
						</Link>
						. Learn more about the{" "}
						<a className={linkClasses} href="/docs/api">
							API
						</a>
						.
					</p>

					{children}
				</Section>
			</div>
		</DashboardPage>
	);
}
