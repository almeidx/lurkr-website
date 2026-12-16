import { Button, ListBox, Select, Skeleton, Surface } from "@heroui/react";
import { linkVariants, typographyVariants } from "@heroui/styles";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CatchBoundary, Link } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, Suspense, useState } from "react";
import { object, parse } from "valibot";
import Star from "~icons/gravity-ui/star";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { api } from "@/lib/api.ts";
import { formValidationLogic, scrollToFirstError, useAppForm } from "@/lib/form.ts";
import { userAdminGuildsQueryOptions } from "@/modules/profile/api.ts";
import { SectionError } from "@/modules/profile/section-error.tsx";
import { PremiumTier, type User } from "@/modules/session/api.ts";
import { currentUserQueryOptions } from "@/modules/session/queries.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";

type PremiumGuild = User["premiumGuild"];

const premiumGuildSchema = object({ guildId: requiredSnowflake });

interface PremiumGuildManagerProps {
	readonly premium: PremiumTier;
	readonly premiumGuild: PremiumGuild;
}

export function PremiumGuildManager({ premium, premiumGuild }: PremiumGuildManagerProps) {
	return (
		<PremiumGuildLayout>
			{premium === PremiumTier.Guild ? (
				<CatchBoundary
					errorComponent={GuildsError}
					getResetKey={() => "premium-guild"}
					onCatch={(error) => console.error("Failed to fetch the user's guilds", error)}
				>
					<Suspense fallback={<Skeleton className="h-10 w-full rounded-xl" />}>
						<PremiumGuildForm premiumGuild={premiumGuild} />
					</Suspense>
				</CatchBoundary>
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

function PremiumGuildForm({ premiumGuild }: { readonly premiumGuild: PremiumGuild }) {
	const queryClient = useQueryClient();
	const { data: guilds } = useSuspenseQuery(userAdminGuildsQueryOptions());
	const [error, setError] = useState<string | null>(null);

	function setPremiumGuild(guild: PremiumGuild) {
		queryClient.setQueryData(currentUserQueryOptions().queryKey, (user): User | null | undefined =>
			user ? { ...user, premiumGuild: guild } : user,
		);
	}

	const assign = useMutation({
		mutationFn: async (guildId: Snowflake) =>
			api.post("users/@me/premium-guild", { json: { guildId } }).json<NonNullable<PremiumGuild>>(),
		onError: (error) => setError(extractErrorMessage(error, "Failed to assign premium guild.")),
		onMutate: () => setError(null),
		onSuccess: setPremiumGuild,
	});

	const form = useAppForm({
		defaultValues: { guildId: premiumGuild?.id ?? null },
		onSubmit: ({ formApi, value }) =>
			assign.mutate(parse(premiumGuildSchema, value).guildId, {
				onSuccess: (guild) => formApi.reset({ guildId: guild.id }),
			}),
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: premiumGuildSchema },
	});

	const remove = useMutation({
		mutationFn: async () => api.delete("users/@me/premium-guild"),
		onError: (error) => setError(extractErrorMessage(error, "Failed to remove premium guild.")),
		onMutate: () => setError(null),
		onSuccess: () => {
			setPremiumGuild(null);
			form.reset({ guildId: null });
		},
	});

	if (!guilds) {
		return <GuildsError />;
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the select
		<form className="space-y-4" noValidate onSubmit={handleSubmit}>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
				<form.Field name="guildId">
					{(field) => (
						<div className="flex flex-1 flex-col gap-1">
							<Select
								aria-describedby={fieldAria(field)["aria-describedby"]}
								aria-label="Premium server"
								isInvalid={!field.state.meta.isValid}
								onBlur={field.handleBlur}
								onChange={(key) => {
									if (key) {
										field.handleChange(key as Snowflake);
										setError(null);
									}
								}}
								placeholder="Select a server"
								value={field.state.value}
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
							<FieldError field={field} />
						</div>
					)}
				</form.Field>

				<div className="flex gap-2">
					<form.Subscribe selector={(state) => !state.isDefaultValue && state.values.guildId !== null}>
						{(canSave) =>
							canSave ? (
								<Button isDisabled={assign.isPending} type="submit" variant="primary">
									{assign.isPending ? "Saving..." : "Save"}
								</Button>
							) : null
						}
					</form.Subscribe>
					{premiumGuild && (
						<Button isDisabled={remove.isPending} onPress={() => remove.mutate()} variant="danger">
							{remove.isPending ? "Removing..." : "Remove"}
						</Button>
					)}
				</div>
			</div>

			{error && <p className="text-sm text-danger-soft-foreground">{error}</p>}
		</form>
	);
}

function GuildsError() {
	return (
		<SectionError
			description="Refresh the page to manage your premium server."
			title="Your servers could not be loaded"
		/>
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
