import { Focusable, Tooltip } from "@heroui/react";
import { buttonVariants, linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import Briefcase from "~icons/gravity-ui/briefcase";
import LogoGithub from "~icons/gravity-ui/logo-github";
import ThumbsUp from "~icons/gravity-ui/thumbs-up";
import Discord from "~icons/simple-icons/discord";
import { ExternalLink } from "@/components/external-link.tsx";
import { ColorSchemeSwitch } from "@/components/layout/color-scheme-switch.tsx";
import { LurkrMark } from "@/components/lurkr-mark.tsx";
import { BOT_INVITE, GITHUB_REPOSITORY_URL, SUPPORT_SERVER_INVITE, TOPGG_URL } from "@/lib/shared-links.ts";

const footerLinkClasses = linkVariants().base({
	className: "min-h-8 items-center font-semibold text-muted no-underline hover:text-foreground hover:underline",
});
const footerIconLinkClasses = buttonVariants({
	className: "size-11 bg-white/10 text-foreground hover:bg-white/20 md:size-11",
	isIconOnly: true,
	variant: "ghost",
});

const SOCIAL_LINKS = [
	{ href: SUPPORT_SERVER_INVITE, icon: Discord, label: "Support server on Discord" },
	{ href: GITHUB_REPOSITORY_URL, icon: LogoGithub, label: "GitHub" },
	{ href: `${TOPGG_URL}&utm_campaign=footer`, icon: ThumbsUp, label: "Vote on Top.gg" },
	{ href: "https://forms.gle/CMBktm14LfnyekbQ9", icon: Briefcase, label: "Backend developer application" },
];

export function Footer() {
	// Can't be top-level otherwise defaults to 1970 in workers
	const currentYear = getCurrentYear();

	return (
		<footer className="panel">
			<div className="container mx-auto flex flex-col gap-8 px-4 py-10">
				<div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
					<Link className="w-fit shrink-0 rounded-xl" to="/">
						<LurkrMark className="h-auto w-16" label="Lurkr home" />
					</Link>

					<nav aria-label="Footer" className="mr-auto">
						<ul className="flex flex-wrap gap-x-6 gap-y-1">
							<li>
								<ExternalLink className={footerLinkClasses} href={BOT_INVITE}>
									Invite
								</ExternalLink>
							</li>
							<li>
								<a className={footerLinkClasses} href="/docs">
									Docs
								</a>
							</li>
							<li>
								<a className={footerLinkClasses} href="/docs/changelog">
									Changelog
								</a>
							</li>
							<li>
								<Link className={footerLinkClasses} to="/status">
									Status
								</Link>
							</li>
							<li>
								<Link className={footerLinkClasses} to="/privacy">
									Privacy
								</Link>
							</li>
							<li>
								<Link className={footerLinkClasses} to="/terms">
									Terms
								</Link>
							</li>
						</ul>
					</nav>

					<ul className="flex items-center gap-2">
						{SOCIAL_LINKS.map(({ href, icon: Icon, label }) => (
							<li key={href}>
								<Tooltip>
									<Focusable>
										<ExternalLink className={footerIconLinkClasses} href={href}>
											<Icon aria-label={label} className="size-5" />
										</ExternalLink>
									</Focusable>
									<Tooltip.Content>{label}</Tooltip.Content>
								</Tooltip>
							</li>
						))}
					</ul>
				</div>

				<div className="flex flex-col-reverse items-center gap-4 sm:flex-row sm:justify-between">
					<p className="text-sm text-muted" suppressHydrationWarning>
						© {currentYear} Lurkr Team. All rights reserved.
					</p>
					<ColorSchemeSwitch />
				</div>
			</div>
		</footer>
	);
}

function getCurrentYear() {
	return new Date().getFullYear();
}
