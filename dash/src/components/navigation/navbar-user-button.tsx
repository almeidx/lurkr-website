import { Await } from "@tanstack/react-router";
import { Suspense } from "react";
import { ProfileButton } from "@/components/navigation/profile.tsx";
import { SignInButton } from "@/components/navigation/sign-in.tsx";
import type { User } from "@/lib/auth.ts";

export function NavbarUserButton({ user }: { readonly user: Promise<User | null> }) {
	return (
		<Suspense fallback={<SignInButton />}>
			<Await promise={user}>{(user) => (user ? <ProfileButton {...user} /> : <SignInButton />)}</Await>
		</Suspense>
	);
}
