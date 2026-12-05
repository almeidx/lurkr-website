import { Focusable, Separator, Tooltip } from "@heroui/react";
import { buttonVariants, linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import GitHub from "~icons/fa-brands/github";
import Briefcase from "~icons/gravity-ui/briefcase";
import ThumbsUp from "~icons/gravity-ui/thumbs-up";
import Discord from "~icons/simple-icons/discord";
import logoImg from "@/assets/logo.webp";
import { ColorSchemeSwitch } from "@/components/navigation/color-scheme-switch.tsx";
import { BOT_INVITE, GITHUB_REPOSITORY_URL, SUPPORT_SERVER_INVITE, TOPGG_URL } from "@/shared-links.ts";

const footerLinkClasses = linkVariants().base({ className: "text-muted no-underline hover:text-foreground" });
const footerIconLinkClasses = buttonVariants({ className: "text-muted", isIconOnly: true, variant: "tertiary" });

export function Footer() {
	// Can't be top-level otherwise defaults to 1970 in workers
	const currentYear = getCurrentYear();

	return (
		<footer className="border-t border-separator">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10">
				{/* The logo, the column headings and the social links share the first row's centre line */}
				<div className="flex flex-col items-start justify-between gap-8 md:flex-row">
					<div className="flex w-full flex-col items-start gap-4 md:w-auto">
						<Link className="flex items-center gap-3 transition-opacity hover:opacity-80" to="/">
							<img
								alt="Lurkr logo"
								className="-ml-1.5 size-10"
								decoding="async"
								height={40}
								loading="lazy"
								src={logoImg}
								width={40}
							/>
							<span className="text-xl font-bold">Lurkr</span>
						</Link>
						<p className="max-w-xs text-left text-sm text-muted">
							The ultimate Discord leveling bot. Track activity, reward engagement, and build thriving communities.
						</p>
					</div>

					<div className="grid w-full grid-cols-2 gap-6 md:flex md:w-auto md:flex-row md:gap-12">
						<div className="flex flex-col items-start gap-3">
							<p className="text-sm font-semibold text-foreground md:flex md:h-10 md:items-center">Product</p>
							<div className="flex flex-col gap-2 text-left md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-2">
								<a className={footerLinkClasses} href={BOT_INVITE} rel="external noopener noreferrer" target="_blank">
									Invite
								</a>
								<a className={footerLinkClasses} href="/docs/changelog">
									Changelog
								</a>
								<a className={footerLinkClasses} href="/docs">
									Docs
								</a>
								<Link className={footerLinkClasses} to="/status">
									Status
								</Link>
							</div>
						</div>

						<div className="flex flex-col items-start gap-3">
							<p className="text-sm font-semibold text-foreground md:flex md:h-10 md:items-center">Legal</p>
							<div className="flex flex-col gap-2 text-left">
								<Link className={footerLinkClasses} to="/privacy">
									Privacy
								</Link>
								<Link className={footerLinkClasses} to="/terms">
									Terms
								</Link>
							</div>
						</div>
					</div>

					<div className="flex w-full items-center justify-start gap-3 md:h-10 md:w-auto">
						<Tooltip>
							<Focusable>
								<a
									className={`${footerIconLinkClasses} hover:bg-blurple/20 hover:text-blurple`}
									href={SUPPORT_SERVER_INVITE}
									rel="external noopener noreferrer"
									target="_blank"
								>
									<Discord aria-label="Discord" className="size-5" />
								</a>
							</Focusable>
							<Tooltip.Content>Discord</Tooltip.Content>
						</Tooltip>
						<Tooltip>
							<Focusable>
								<a
									className={`${footerIconLinkClasses} hover:text-foreground`}
									href={GITHUB_REPOSITORY_URL}
									rel="external noopener noreferrer"
									target="_blank"
								>
									<GitHub aria-label="GitHub" className="size-5" />
								</a>
							</Focusable>
							<Tooltip.Content>GitHub</Tooltip.Content>
						</Tooltip>
						<Tooltip>
							<Focusable>
								<a
									className={`${footerIconLinkClasses} hover:bg-topgg/20 hover:text-topgg`}
									href={`${TOPGG_URL}&utm_campaign=footer`}
									rel="external noopener noreferrer"
									target="_blank"
								>
									<ThumbsUp aria-label="Vote on Top.gg" className="size-5" />
								</a>
							</Focusable>
							<Tooltip.Content>Vote on Top.gg</Tooltip.Content>
						</Tooltip>
						<Tooltip>
							<Focusable>
								<a
									className={`${footerIconLinkClasses} hover:text-foreground`}
									href="https://forms.gle/CMBktm14LfnyekbQ9"
									rel="external noopener noreferrer"
									target="_blank"
								>
									<Briefcase aria-label="Backend developer application" className="size-5" />
								</a>
							</Focusable>
							<Tooltip.Content>Backend developer application</Tooltip.Content>
						</Tooltip>
					</div>
				</div>

				<Separator />

				<div className="flex flex-col-reverse items-center gap-4 sm:flex-row sm:justify-between">
					<p className="text-xs text-muted" suppressHydrationWarning>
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
