import { buttonVariants } from "@heroui/styles";
import ArrowRightToSquare from "~icons/gravity-ui/arrow-right-to-square";
import { SIGN_IN_URL } from "@/modules/session/sign-in.ts";

export function SignInButton() {
	return (
		<a className={buttonVariants({ className: "w-full md:w-auto", variant: "primary" })} href={SIGN_IN_URL}>
			<ArrowRightToSquare className="size-4" />
			Log in
		</a>
	);
}
