import { Button, Disclosure, Surface } from "@heroui/react";
import { useSelector } from "@tanstack/react-form";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { useNestedForm } from "@/components/form/sub-field.tsx";
import type { Emoji, Role } from "@/modules/dashboard/api-types.ts";
import { levelUpMessagePlaceholders } from "@/modules/dashboard/leveling/level-up-message-placeholders.ts";

const EmbedBuilder = lazy(async () =>
	import("@/modules/dashboard/messages/embed/embed-builder.tsx").then((mod) => ({ default: mod.EmbedBuilder })),
);

const NAME = "xpMessageEmbed";

export function LevelUpMessageEmbed({ actions, emojis, roles }: LevelUpMessageEmbedProps) {
	const form = useNestedForm();
	const [isExpanded, setIsExpanded] = useState(false);
	// An error in the embed is shown under its input, so the editor stays open while there is one
	const hasErrors = useSelector(form.store, (state) =>
		Object.entries(state.fieldMeta).some(
			([name, meta]) => (name === NAME || name.startsWith(`${NAME}.`)) && meta !== undefined && !meta.isValid,
		),
	);

	// Opened by an error, it stays open once the error is fixed: it is being typed in
	if (hasErrors && !isExpanded) {
		setIsExpanded(true);
	}

	return (
		<Disclosure className="max-w-3xl" isExpanded={isExpanded} onExpandedChange={setIsExpanded}>
			<Disclosure.Heading>
				<Button fullWidth slot="trigger" variant="secondary">
					Embed
					<Disclosure.Indicator />
				</Button>
			</Disclosure.Heading>

			{/* Opened by a field that blocks the save, the panel is not animated: the field is scrolled to where it ends up */}
			<Disclosure.Content className={hasErrors ? "transition-none" : undefined}>
				{/* The body is padded: pulled back out, the editor shares the edges of the button that opens it */}
				<Disclosure.Body className="-mx-2">
					<Surface className="rounded-2xl border border-border p-4" variant="transparent">
						<Suspense>
							<EmbedBuilder
								actions={actions}
								emojis={emojis}
								name={NAME}
								placeholders={levelUpMessagePlaceholders}
								roles={roles}
							/>
						</Suspense>
					</Surface>
				</Disclosure.Body>
			</Disclosure.Content>
		</Disclosure>
	);
}

interface LevelUpMessageEmbedProps {
	readonly actions: ReactNode;
	readonly emojis: Emoji[];
	readonly roles: Role[];
}
