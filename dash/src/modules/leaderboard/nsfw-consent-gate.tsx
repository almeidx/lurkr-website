import { Button, Surface } from "@heroui/react";
import { buttonVariants, typographyVariants } from "@heroui/styles";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import Cookies from "js-cookie";
import { queryKeys } from "@/lib/query-keys.ts";
import { NSFW_CONSENT_ACK, NSFW_CONSENT_COOKIE } from "@/modules/leaderboard/api.ts";

const NSFW_CONSENT_DAYS = 30;

export function NsfwConsentGate({ guildName }: NsfwConsentGateProps) {
	const queryClient = useQueryClient();

	function confirmAdult() {
		Cookies.set(NSFW_CONSENT_COOKIE, NSFW_CONSENT_ACK, {
			expires: NSFW_CONSENT_DAYS,
			sameSite: "strict",
			secure: true,
		});

		// The consent is for every age-restricted leaderboard, and each cached one was loaded without it
		void queryClient.invalidateQueries({ queryKey: queryKeys.levels() });
	}

	return (
		<div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-8">
			<Surface className="w-full max-w-xl rounded-xl p-6 text-center">
				<h1 className={typographyVariants({ align: "center", type: "h3" }).base()}>Age-restricted leaderboard</h1>

				<p className="mt-3">
					{guildName} is flagged as an age-restricted (NSFW) server by Discord. You must be 18 or older to view its
					leaderboard.
				</p>

				<div className="mt-6 flex flex-wrap justify-center gap-3">
					<Button onPress={confirmAdult} variant="primary">
						I'm 18 or older
					</Button>

					<Link className={buttonVariants({ variant: "secondary" })} to="/levels">
						Back to leaderboards
					</Link>
				</div>
			</Surface>
		</div>
	);
}

interface NsfwConsentGateProps {
	/** The leaderboard's route param, which its queries are keyed by. */
	readonly guildName: string;
}
