import { Tooltip } from "@heroui/react";
import { buttonVariants, linkVariants } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import GitHub from "~icons/fa-brands/github";
import Briefcase from "~icons/gravity-ui/briefcase";
import ThumbsUp from "~icons/gravity-ui/thumbs-up";
import Discord from "~icons/simple-icons/discord";
import logoImg from "@/assets/logo.webp";
import { BOT_INVITE, GITHUB_REPOSITORY_URL, SUPPORT_SERVER_INVITE, TOPGG_URL } from "@/shared-links.ts";

const footerLinkClasses = clsx(linkVariants().base(), "text-white/50 no-underline hover:text-white");
const footerIconLinkClasses = clsx(buttonVariants({ isIconOnly: true, variant: "ghost" }), "bg-white/5 text-white/60");

export function Footer() {
	// Can't be top-level otherwise defaults to 1970 in workers
	const currentYear = getCurrentYear();

	return (
		<footer className="border-t border-white/10 bg-black/20">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10">
				<div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
					<div className="flex w-full flex-col items-start gap-4 md:w-auto">
						<Link className="flex items-center gap-3 transition-opacity hover:opacity-80" to="/">
							<img
								alt="Lurkr logo"
								className="size-10"
								decoding="async"
								height={40}
								loading="lazy"
								src={logoImg}
								width={40}
							/>
							<span className="text-xl font-bold">Lurkr</span>
						</Link>
						<p className="max-w-xs text-left text-sm text-white/50">
							The ultimate Discord leveling bot. Track activity, reward engagement, and build thriving communities.
						</p>
					</div>

					<div className="grid w-full grid-cols-2 gap-6 md:flex md:w-auto md:flex-row md:gap-12">
						<div className="flex flex-col items-start gap-3">
							<p className="text-sm font-semibold text-white/70">Product</p>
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
							<p className="text-sm font-semibold text-white/70">Legal</p>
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

					<div className="flex w-full items-center justify-start gap-3 md:w-auto">
						<Tooltip>
							<Tooltip.Trigger>
								<a
									className={`${footerIconLinkClasses} hover:bg-blurple/20 hover:text-blurple`}
									href={SUPPORT_SERVER_INVITE}
									rel="external noopener noreferrer"
									target="_blank"
								>
									<Discord aria-label="Discord" className="size-5" />
								</a>
							</Tooltip.Trigger>
							<Tooltip.Content>Discord</Tooltip.Content>
						</Tooltip>
						<Tooltip>
							<Tooltip.Trigger>
								<a
									className={`${footerIconLinkClasses} hover:bg-white/10 hover:text-white`}
									href={GITHUB_REPOSITORY_URL}
									rel="external noopener noreferrer"
									target="_blank"
								>
									<GitHub aria-label="GitHub" className="size-5" />
								</a>
							</Tooltip.Trigger>
							<Tooltip.Content>GitHub</Tooltip.Content>
						</Tooltip>
						<Tooltip>
							<Tooltip.Trigger>
								<a
									className={`${footerIconLinkClasses} hover:bg-[#FF3366]/20 hover:text-[#FF3366]`}
									href={`${TOPGG_URL}&utm_campaign=footer`}
									rel="external noopener noreferrer"
									target="_blank"
								>
									<ThumbsUp aria-label="Vote on Top.gg" className="size-5" />
								</a>
							</Tooltip.Trigger>
							<Tooltip.Content>Vote on Top.gg</Tooltip.Content>
						</Tooltip>
						<Tooltip>
							<Tooltip.Trigger>
								<a
									className={`${footerIconLinkClasses} hover:bg-white/10 hover:text-white`}
									href="https://forms.gle/CMBktm14LfnyekbQ9"
									rel="external noopener noreferrer"
									target="_blank"
								>
									<Briefcase aria-label="Backend developer application" className="size-5" />
								</a>
							</Tooltip.Trigger>
							<Tooltip.Content>Backend developer application</Tooltip.Content>
						</Tooltip>
					</div>
				</div>

				<div className="h-px w-full bg-white/10" />

				<p className="text-center text-xs text-white/40" suppressHydrationWarning>
					© {currentYear} Lurkr Team. All rights reserved.
				</p>
			</div>
		</footer>
	);
}

function getCurrentYear() {
	return new Date().getFullYear();
}
