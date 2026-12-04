import { Button, ListBox, Select, Surface, Typography } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import Star from "~icons/gravity-ui/star";
import { api } from "@/lib/api.ts";
import { PremiumTier } from "@/lib/auth.ts";
import type { UserGuildInfo } from "@/lib/guild.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { SectionError } from "./-section-error.tsx";

interface PremiumGuild {
	id: string;
	icon: string | null;
	name: string;
}

interface PremiumGuildManagerProps {
	readonly guilds: UserGuildInfo[] | null;
	readonly premium: PremiumTier;
	readonly premiumGuild: PremiumGuild | null;
}

export function PremiumGuildManager({ guilds, premium, premiumGuild }: PremiumGuildManagerProps) {
	const [currentGuild, setCurrentGuild] = useState<PremiumGuild | null>(premiumGuild);
	const [selectedGuildId, setSelectedGuildId] = useState<string | null>(premiumGuild?.id ?? null);
	const [isSaving, setIsSaving] = useState(false);
	const [isRemoving, setIsRemoving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const isGuildTier = premium === PremiumTier.Guild;
	const hasChanges = selectedGuildId !== (currentGuild?.id ?? null);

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
			setSelectedGuildId(null);
		} catch (error) {
			setError(extractErrorMessage(error, "Failed to remove premium guild."));
		}
		setIsRemoving(false);
	}

	return (
		<div className="space-y-4">
			<div>
				<div className="flex items-center gap-2">
					<Star className="size-5 text-muted" />
					<Typography render={({ children, ...domProps }) => <h3 {...domProps}>{children}</h3>} type="h5">
						Premium Guild
					</Typography>
				</div>
				<p className="text-sm text-muted">
					Assign your premium benefits to a server for increased configuration limits.
				</p>
			</div>

			{isGuildTier ? (
				guilds ? (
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
		</div>
	);
}
