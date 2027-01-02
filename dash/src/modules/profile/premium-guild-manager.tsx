import { Button, ListBox, Select, Surface } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { notifyManager, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { object, parse } from "valibot";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import { assignPremiumGuild, removePremiumGuild } from "@/modules/profile/api.ts";
import { InlineError } from "@/modules/profile/inline-error.tsx";
import { PremiumGuildFormSkeleton, PremiumGuildHeader } from "@/modules/profile/premium-guild-manager-skeleton.tsx";
import { AdminGuildsError, SectionBoundary } from "@/modules/profile/section.tsx";
import { useSectionWork } from "@/modules/profile/use-section-work.ts";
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
					fallback={<PremiumGuildFormSkeleton hasPremiumGuild={premiumGuild !== null} />}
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

function PremiumGuildForm({ premiumGuild }: { readonly premiumGuild: PremiumGuild }) {
	const queryClient = useQueryClient();
	const { data: guilds } = useSuspenseQuery(userAdminGuildsQueryOptions());
	const { claimField, edited, error, fail, startWrite, write } = useSectionWork<"removing" | "saving">();

	const mutation = useMutation({
		mutationFn: async (guildId: Snowflake | null) => {
			if (guildId) return assignPremiumGuild(guildId);

			await removePremiumGuild();
			return null;
		},
		onSuccess: (premiumGuild) => setCurrentUser(queryClient, { premiumGuild }),
		// A write outlives the page: one started after coming back waits for it
		scope: { id: "premium-guild" },
	});

	const form = useAppForm({
		defaultValues: { guildId: premiumGuild?.id ?? null },
		onSubmit: ({ value }) => {
			const { guildId } = parse(premiumGuildSchema, value);
			const task = startWrite("saving");
			if (!task) return;

			mutation.mutate(guildId, {
				onError: (error) => fail(task, error, "Failed to assign premium guild."),
				onSuccess: (saved) => showSaved(task, saved),
			});
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: premiumGuildSchema },
	});

	/** Resets the form to what was saved. A server picked during the write stays selected, to be saved next. */
	function showSaved(task: symbol, saved: PremiumGuild) {
		// After the query's own notification: a render with the old saved value would put that back in the field first
		notifyManager.schedule(() => {
			const picked = form.state.values.guildId;

			form.reset({ guildId: saved?.id ?? null });
			if (!claimField(task)) form.setFieldValue("guildId", picked);
		});
	}

	function handleRemove() {
		const task = startWrite("removing");
		if (!task) return;

		mutation.mutate(null, {
			onError: (error) => fail(task, error, "Failed to remove premium guild."),
			onSuccess: (saved) => showSaved(task, saved),
		});
	}

	if (!guilds) {
		return <GuildsError />;
	}

	// Made here, not in the field: that renders again for each pick, and with it an option for every server
	const options = guilds.map((guild) => (
		<ListBox.Item id={guild.id} key={guild.id} textValue={guild.name}>
			{guild.name}
			<ListBox.ItemIndicator />
		</ListBox.Item>
	));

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
										edited();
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
									<ListBox>{options}</ListBox>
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
								<Button isDisabled={write !== null} type="submit" variant="primary">
									{write === "saving" ? "Saving..." : "Save"}
								</Button>
							) : null
						}
					</form.Subscribe>
					{premiumGuild && (
						<Button isDisabled={write !== null} onPress={handleRemove} variant="danger">
							{write === "removing" ? "Removing..." : "Remove"}
						</Button>
					)}
				</div>
			</div>

			<InlineError error={error} />
		</form>
	);
}
