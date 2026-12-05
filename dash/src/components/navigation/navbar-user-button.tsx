import { Await } from "@tanstack/react-router";
import { type ComponentType, Suspense, useDeferredValue } from "react";
import { SignInButton } from "@/components/navigation/sign-in.tsx";
import type { User } from "@/lib/auth.ts";

export function NavbarUserButton({ signedIn: SignedIn, user }: NavbarUserButtonProps) {
	// Reloading the root route replaces the promise: the button for the previous one stays until the new one settles.
	const settledUser = useDeferredValue(user);

	return (
		<Suspense fallback={<SignInButton />}>
			<Await promise={settledUser}>{(user) => (user ? <SignedIn {...user} /> : <SignInButton />)}</Await>
		</Suspense>
	);
}

interface NavbarUserButtonProps {
	readonly signedIn: ComponentType<User>;
	readonly user: Promise<User | null>;
}
