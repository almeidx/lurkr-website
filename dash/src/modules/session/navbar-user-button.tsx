import { Await } from "@tanstack/react-router";
import { Suspense, useDeferredValue } from "react";
import type { User } from "@/modules/session/api.ts";
import { ProfileButton } from "@/modules/session/profile-button.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

export function NavbarUserButton({ user }: { readonly user: Promise<User | null> }) {
	// Reloading the root route replaces the promise: the button for the previous one stays until the new one settles.
	const settledUser = useDeferredValue(user);

	return (
		<Suspense fallback={<SignInButton />}>
			<Await promise={settledUser}>{(user) => (user ? <ProfileButton {...user} /> : <SignInButton />)}</Await>
		</Suspense>
	);
}
