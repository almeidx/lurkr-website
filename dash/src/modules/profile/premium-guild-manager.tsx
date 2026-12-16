import { Button, ListBox, Select, Skeleton, Surface } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { object, parse } from "valibot";
import Star from "~icons/gravity-ui/star";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import { assignPremiumGuild, removePremiumGuild } from "@/modules/profile/api.ts";
import { InlineError, useInlineError } from "@/modules/profile/inline-error.tsx";
import { AdminGuildsError, SectionBoundary, SectionHeader } from "@/modules/profile/section.tsx";
import { PremiumTier, type User } from "@/modules/session/api-types.ts";
import { setCurrentUser, userAdminGuildsQueryOptions } from "@/modules/session/api.ts";
import { requiredSnowflake } from "@/utils/schemas.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

type PremiumGuild = User["premiumGuild"];

const premiumGuildSchema = object({ guildId: requiredSnowflake });

function GuildsError() {
	return <AdminGuildsError retryTo="manage your premium server" />;
}

interface PremiumGuildManagerProps {
	readonly premium: PremiumTier;
	readonly premiumGuild: PremiumGuild;
}

export function PremiumGuildManager({ premium, premiumGuild }: PremiumGuildManagerProps) {
	return (
		<>
			<PremiumGuildHeader />

			{premium === PremiumTier.Guild ? (
				<SectionBoundary
					errorComponent={GuildsError}
					fallback={<Skeleton className="h-10 w-full rounded-xl" />}
					resetKey="premium-guild"
					what="the user's guilds"
				>
					<PremiumGuildForm premiumGuild={premiumGuild} />
				</SectionBoundary>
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
		</>
	);
}

export function PremiumGuildManagerSkeleton() {
	return (
		<>
			<PremiumGuildHeader />
			<Skeleton className="h-10 w-full rounded-xl" />
		</>
	);
}

function PremiumGuildForm({ premiumGuild }: { readonly premiumGuild: PremiumGuild }) {
	const queryClient = useQueryClient();
	const { data: guilds } = useSuspenseQuery(userAdminGuildsQueryOptions());
	const { error, reportTo, setError } = useInlineError();

	const assign = useMutation({
		mutationFn: assignPremiumGuild,
		...reportTo("Failed to assign premium guild."),
		onSuccess: (premiumGuild) => setCurrentUser(queryClient, { premiumGuild }),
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
		mutationFn: removePremiumGuild,
		...reportTo("Failed to remove premium guild."),
		onSuccess: () => {
			setCurrentUser(queryClient, { premiumGuild: null });
			form.reset({ guildId: null });
		},
	});

	if (!guilds) {
		return <GuildsError />;
	}

	return (
		// `noValidate`: the schema is the only validator, and reports its errors under the select
		<form className="space-y-4" noValidate onSubmit={submitHandler(form)}>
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

			<InlineError error={error} />
		</form>
	);
}

function PremiumGuildHeader() {
	return (
		<SectionHeader
			description="Assign your premium benefits to a server for increased configuration limits."
			icon={Star}
			title="Premium Guild"
		/>
	);
}
