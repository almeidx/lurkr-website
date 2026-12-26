import { Button, Card } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import Cookies from "js-cookie";
import { useState } from "react";

export const COOKIE_NOTICE_COOKIE = "biscuits";
export const COOKIE_NOTICE_ACK = "aye";

const linkClasses = linkVariants().base();

export function CookieNotice({ defaultHasConsented }: { readonly defaultHasConsented: boolean }) {
	const [hasConsented, setHasConsented] = useState(defaultHasConsented);

	if (hasConsented) {
		return null;
	}

	function acceptCookies() {
		Cookies.set(COOKIE_NOTICE_COOKIE, COOKIE_NOTICE_ACK, {
			expires: 365,
			// Lax, not strict: the server has to see it when a link on another site opens the dashboard
			sameSite: "lax",
			secure: true,
		});

		setHasConsented(true);
	}

	return (
		<Card className="fixed right-4 bottom-4 left-4 z-100003 sm:left-auto sm:max-w-md">
			<Card.Header>
				<Card.Title>Cookies</Card.Title>
				<Card.Description>
					We use functional cookies to provide you with the best experience on our website. For more information, please
					refer to our{" "}
					<Link className={linkClasses} to="/privacy">
						Privacy Policy
					</Link>
					.
				</Card.Description>
			</Card.Header>

			<Card.Footer>
				<Button onPress={acceptCookies} size="sm">
					Accept cookies
				</Button>
			</Card.Footer>
		</Card>
	);
}
