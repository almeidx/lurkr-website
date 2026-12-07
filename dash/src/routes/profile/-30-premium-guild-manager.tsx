import { Button, ListBox, Select, Skeleton, Surface } from "@heroui/react";
import { linkVariants, typographyVariants } from "@heroui/styles";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import Star from "~icons/gravity-ui/star";
import { api } from "@/lib/api.ts";
import { PremiumTier } from "@/lib/auth.ts";
import { currentUserQueryOptions } from "@/routes/guilds/-queries.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { userAdminGuildsQueryOptions } from "./-queries.ts";
import { SectionError } from "./-section-error.tsx";

interface PremiumGuild {
	id: string;
	icon: string | null;
	name: string;
}

interface PremiumGuildManagerProps {
	readonly premium: PremiumTier;
	readonly premiumGuild: PremiumGuild | null;
}

export function PremiumGuildManager({ premium, premiumGuild }: PremiumGuildManagerProps) {
	const queryClient = useQueryClient();
	const guildsQuery = useQuery({ ...userAdminGuildsQueryOptions(), enabled: premium === PremiumTier.Guild });
	const guilds = guildsQuery.data;
	const [currentGuild, setCurrentGuild] = useState<PremiumGuild | null>(premiumGuild);
	const [selectedGuildId, setSelectedGuildId] = useState<string | null>(premiumGuild?.id ?? null);
	const [isSaving, setIsSaving] = useState(false);
	const [isRemoving, setIsRemoving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const isGuildTier = premium === PremiumTier.Guild;
	const hasChanges = selectedGuildId !== (currentGuild?.id ?? null);

	// The page reads the user from the cache when it is opened again
	function setCachedGuild(guild: PremiumGuild | null) {
		queryClient.setQueryData(currentUserQueryOptions().queryKey, (user) => user && { ...user, premiumGuild: guild });
	}

	useEffect(() => {
		if (guildsQuery.error) console.error("Failed to fetch the user's guilds", guildsQuery.error);
	}, [guildsQuery.error]);

	async function handleSave() {
		if (!selectedGuildId) return;
		setError(null);
		setIsSaving(true);

		try {
			const guild = await api
				.post("users/@me/premium-guild", {
					json: { guildId: selectedGuildId },
				})
				.json<PremiumGuild>();
			setCurrentGuild(guild);
			setCachedGuild(guild);
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to assign premium guild."));
		}
		setIsSaving(false);
	}

	async function handleRemove() {
		setError(null);
		setIsRemoving(true);

		try {
			await api.delete("users/@me/premium-guild");

			setCurrentGuild(null);
			setCachedGuild(null);
			setSelectedGuildId(null);
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to remove premium guild."));
		}
		setIsRemoving(false);
	}

	return (
		<PremiumGuildLayout>
			{isGuildTier ? (
				guildsQuery.isPending ? (
					<Skeleton className="h-10 w-full rounded-xl" />
				) : guilds ? (
					<>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
							<Select
								className="flex-1"
								onChange={(key) => {
									if (key) {
										setSelectedGuildId(key as string);
										setError(null);
									}
								}}
								placeholder="Select a server"
								value={selectedGuildId}
							>
								<Select.Trigger>
									<Select.Value />
									<Select.Indicator />
								</Select.Trigger>
								<Select.Popover>
									<ListBox>
										{guilds.map((guild) => (
											<ListBox.Item id={guild.id} key={guild.id} textValue={guild.name}>
												{guild.name}
												<ListBox.ItemIndicator />
											</ListBox.Item>
										))}
									</ListBox>
								</Select.Popover>
							</Select>

							<div className="flex gap-2">
								{hasChanges && selectedGuildId && (
									<Button isDisabled={isSaving} onPress={handleSave} variant="primary">
										{isSaving ? "Saving..." : "Save"}
									</Button>
								)}
								{currentGuild && (
									<Button isDisabled={isRemoving} onPress={handleRemove} variant="danger">
										{isRemoving ? "Removing..." : "Remove"}
									</Button>
								)}
							</div>
						</div>

						{error && <p className="text-sm text-danger-soft-foreground">{error}</p>}
					</>
				) : (
					<SectionError
						description="Refresh the page to manage your premium server."
						title="Your servers could not be loaded"
					/>
				)
			) : (
				<Surface className="rounded-xl px-4 py-3" variant="secondary">
					<p className="text-sm text-muted">
						You need{" "}
						<Link className={linkVariants().base({ className: "underline" })} to="/premium">
							Lurkr Ultimate
						</Link>{" "}
						to assign premium benefits to a server.
					</p>
				</Surface>
			)}
		</PremiumGuildLayout>
	);
}

export function PremiumGuildManagerSkeleton() {
	return (
		<PremiumGuildLayout>
			<Skeleton className="h-10 w-full rounded-xl" />
		</PremiumGuildLayout>
	);
}

function PremiumGuildLayout({ children }: { readonly children: ReactNode }) {
	return (
		<div className="space-y-4">
			<div>
				<div className="flex items-center gap-2">
					<Star className="size-5 text-muted" />
					<h3 className={typographyVariants({ type: "h5" }).base()}>Premium Guild</h3>
				</div>
				<p className="text-sm text-muted">
					Assign your premium benefits to a server for increased configuration limits.
				</p>
			</div>

			{children}
		</div>
	);
}
