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
				<Disclosure.Body className="px-0 pb-0">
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
