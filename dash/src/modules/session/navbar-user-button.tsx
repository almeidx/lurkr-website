import { ProfileButton } from "@/modules/session/profile-button.tsx";
import type { Session } from "@/modules/session/session-state.ts";
import { SessionUser } from "@/modules/session/session-user.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

export function NavbarUserButton() {
	return <SessionUser>{(session) => <SessionButton session={session} />}</SessionUser>;
}

function SessionButton({ session }: { readonly session: Session }) {
	switch (session.status) {
		case "signedIn":
			return <ProfileButton {...session.user} />;
		case "unknown":
			// Neither button would be true: only the room for one is kept, so that the navbar doesn't move
			return (
				<div className="invisible">
					<SignInButton />
				</div>
			);
		case "pending":
		case "signedOut":
			return <SignInButton />;
	}
}
