import { Button, Disclosure, Surface } from "@heroui/react";
import { lazy, Suspense, useState } from "react";
import { flushSync } from "react-dom";
import type { Embed, Emoji, Role } from "@/lib/guild.ts";
import { levelUpMessagePlaceholders } from "./-level-up-message-placeholders.ts";

const EmbedBuilder = lazy(async () =>
	import("@/components/dashboard/embed/EmbedBuilder.tsx").then((mod) => ({ default: mod.EmbedBuilder })),
);

export function LevelUpMessageEmbed({ defaultValue, emojis, roles }: LevelUpMessageEmbedProps) {
	const [expanded, setExpanded] = useState<boolean | "unanimated">(false);

	return (
		<Disclosure className="max-w-3xl" isExpanded={expanded !== false} onExpandedChange={setExpanded}>
			<Disclosure.Heading>
				<Button fullWidth slot="trigger" variant="secondary">
					Embed
					<Disclosure.Indicator />
				</Button>
			</Disclosure.Heading>

			{/* Opened by a field that blocks the save, the panel is not animated: the field is scrolled to where it ends up */}
			<Disclosure.Content className={expanded === "unanimated" ? "transition-none" : undefined}>
				{/* The body is padded: pulled back out, the editor shares the edges of the button that opens it */}
				<Disclosure.Body className="-mx-2">
					<Surface
						className="rounded-2xl border border-border p-4"
						// `invalid` doesn't bubble, but is captured: the panel is open before the field is focused
						onInvalidCapture={() => {
							if (!expanded) flushSync(() => setExpanded("unanimated"));
						}}
						variant="transparent"
					>
						<Suspense>
							<EmbedBuilder
								defaultValue={defaultValue}
								emojis={emojis}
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
	readonly emojis: Emoji[];
	readonly roles: Role[];
	readonly defaultValue: Embed | null;
}
