import { Await } from "@tanstack/react-router";
import { Suspense, useDeferredValue } from "react";
import { ProfileButton } from "@/components/navigation/profile.tsx";
import { SignInButton } from "@/components/navigation/sign-in.tsx";
import type { User } from "@/lib/auth.ts";

export function NavbarUserButton({ user }: { readonly user: Promise<User | null> }) {
	// Reloading the root route replaces the promise: the button for the previous one stays until the new one settles.
	const settledUser = useDeferredValue(user);

	return (
		<Suspense fallback={<SignInButton />}>
			<Await promise={settledUser}>{(user) => (user ? <ProfileButton {...user} /> : <SignInButton />)}</Await>
		</Suspense>
	);
}
