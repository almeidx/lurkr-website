import { ProfileButton } from "@/modules/session/profile-button.tsx";
import { SessionUser } from "@/modules/session/session-user.tsx";
import { SignInButton } from "@/modules/session/sign-in-button.tsx";

export function NavbarUserButton() {
	return <SessionUser>{(user) => (user ? <ProfileButton {...user} /> : <SignInButton />)}</SessionUser>;
}
