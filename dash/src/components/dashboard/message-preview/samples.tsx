import { Await, getRouteApi } from "@tanstack/react-router";
import { type ReactNode, Suspense, useDeferredValue } from "react";
import type { User } from "@/lib/auth.ts";
import type { Guild } from "@/lib/guild.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";

const rootRoute = getRouteApi("__root__");

// Who the preview is about when the signed-in user is not known: the examples of the placeholders
const EXAMPLE_USER = {
	avatar: null,
	discriminator: "0",
	globalName: "User",
	id: "1234567890123456789",
	username: "user",
};

// What Discord shows for a user without an avatar
const DEFAULT_AVATAR = "https://cdn.discordapp.com/embed/avatars/0.png";

// The preview is about the signed-in user, whom the root route loads for the navbar
export function SignedInUser({ children }: { readonly children: (user: User | null) => ReactNode }) {
	// As in the navbar: reloading the root route replaces the promise, and the previous user stays until it settles
	const user = useDeferredValue(rootRoute.useLoaderData().user);

	return (
		<Suspense fallback={children(null)}>
			<Await promise={user}>{children}</Await>
		</Suspense>
	);
}

export function mentionedUser(user: User | null) {
	const { globalName, id, username } = user ?? EXAMPLE_USER;
	return { id, name: globalName ?? username };
}

// The values of the placeholders whose example is a description and not a value
export function userSamples(user: User | null): Record<string, string> {
	const { avatar, discriminator, id, username } = user ?? EXAMPLE_USER;

	return {
		"{user.avatar}": userAvatar(id, avatar) ?? DEFAULT_AVATAR,
		"{user.discriminator}": discriminator,
		"{user.id}": id,
		"{user.tag}": discriminator === "0" ? username : `${username}#${discriminator}`,
		"{user.username}": username,
		"{user}": `<@${id}>`,
	};
}

export function guildSamples({ id, name }: Pick<Guild, "id" | "name">): Record<string, string> {
	return { "{guild.id}": id, "{guild.name}": name, "{guild}": name };
}
