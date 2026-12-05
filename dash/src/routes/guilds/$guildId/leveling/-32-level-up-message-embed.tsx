import { Button, Disclosure, Surface } from "@heroui/react";
import { lazy, Suspense } from "react";
import type { Embed, Emoji, Role } from "@/lib/guild.ts";
import { levelUpMessagePlaceholders } from "./-level-up-message-placeholders.ts";

const EmbedBuilder = lazy(async () =>
	import("@/components/dashboard/embed/EmbedBuilder.tsx").then((mod) => ({ default: mod.EmbedBuilder })),
);

export function LevelUpMessageEmbed({ defaultValue, emojis, roles }: LevelUpMessageEmbedProps) {
	return (
		<Disclosure className="max-w-3xl">
			<Disclosure.Heading>
				<Button fullWidth slot="trigger" variant="secondary">
					Embed
					<Disclosure.Indicator />
				</Button>
			</Disclosure.Heading>

			<Disclosure.Content>
				{/* The body is padded: pulled back out, the editor shares the edges of the button that opens it */}
				<Disclosure.Body className="-mx-2">
					<Surface className="rounded-2xl border border-border p-4" variant="transparent">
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
