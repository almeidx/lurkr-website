import { Label, Surface, toast } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import {
	createContext,
	type FormEvent,
	type PropsWithChildren,
	startTransition,
	use,
	useActionState,
	useEffect,
} from "react";
import { requestFormReset } from "react-dom";
import { DashboardPage } from "@/components/dashboard/DashboardPage.tsx";
import { SaveButton } from "@/components/dashboard/SaveButton.tsx";
import { Toggle } from "@/components/Toggle.tsx";
import type { SaveResult } from "@/lib/guild.ts";
import { queryKeys } from "@/lib/query-keys.ts";
import type { SettingField } from "@/lib/setting-field.ts";
import { formValues } from "@/utils/form-values.ts";

type SuccessfulSave = Extract<SaveResult, { ok: true }>;

const LastSaveContext = createContext<SuccessfulSave | null>(null);

/** The last successful save of the surrounding `Form`, if there was one. */
export function useLastSave(): SuccessfulSave | null {
	return use(LastSaveContext);
}

export function Form({ title, action, children, description, settingId, defaultValue }: FormProps) {
	const queryClient = useQueryClient();
	const { guildId } = useParams({ from: "/guilds/$guildId" });
	const [state, save, isPending] = useActionState(async (_state: SaveResult | null, { form, values }: Submission) => {
		const result = await action(values);
		if (result.ok) {
			// The settings, and what else is derived from them: the overview's statuses and the leaderboard, which is
			// keyed by the guild's id or its vanity
			await queryClient.invalidateQueries({ queryKey: queryKeys.guild(guildId) });
			void queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
			// Once the saved values are the defaults, the fields are reset to them. A failed save keeps the edits instead.
			startTransition(() => requestFormReset(form));
		}

		return result;
	}, null);

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		// Not `<form action>`, which React resets after a failed save too, throwing the edits away
		event.preventDefault();
		const form = event.currentTarget;
		const values = formValues(new FormData(form));
		startTransition(() => save({ form, values }));
	}

	useEffect(() => {
		if (state?.ok === false) {
			console.error("Failed to save settings", state.error);
			toast.danger("Failed to save settings", { description: state.error });
		}
	}, [state]);

	return (
		<DashboardPage description={description} title={title}>
			<form className="mb-12 flex flex-col gap-4" onSubmit={handleSubmit}>
				<div className="flex flex-col gap-3 md:flex-row md:items-center">
					{settingId ? (
						<Surface className="flex w-fit items-center gap-4 rounded-2xl px-4 py-2">
							<Label htmlFor={settingId}>Turn this system on or off</Label>

							<Toggle id={settingId} initialValue={defaultValue ?? false} />
						</Surface>
					) : null}

					<SaveButton pending={isPending} success={state?.ok ?? null} />
				</div>

				<LastSaveContext value={state?.ok ? state : null}>{children}</LastSaveContext>
			</form>
		</DashboardPage>
	);
}

interface Submission {
	readonly form: HTMLFormElement;
	readonly values: Record<string, string>;
}

type FormProps = PropsWithChildren<{
	action(values: Record<string, string>): Promise<SaveResult>;
	readonly defaultValue?: boolean;
	readonly description?: string;
	readonly settingId?: SettingField;
	readonly title: string;
}>;
