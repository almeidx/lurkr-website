import { toast } from "@heroui/react";
import { useEffect } from "react";
import { LOGIN_FAILURE_PARAM } from "@/modules/session/sign-in.ts";

export function LoginFailureNotice() {
	useEffect(() => {
		const url = new URL(window.location.href);
		if (!url.searchParams.has(LOGIN_FAILURE_PARAM)) {
			return;
		}

		url.searchParams.delete(LOGIN_FAILURE_PARAM);
		window.history.replaceState(null, "", url);

		toast.danger("Failed to sign in", { description: "Something went wrong while signing you in. Please try again." });
	}, []);

	return null;
}
