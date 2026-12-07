import { Button, Drawer, Separator } from "@heroui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useLocation, useMatch } from "@tanstack/react-router";
import clsx from "clsx";
import { type PropsWithChildren, useEffect, useState } from "react";
import ArrowBackIos from "~icons/material-symbols/arrow-back-ios";
import AutoStories from "~icons/material-symbols/auto-stories";
import Calculate from "~icons/material-symbols/calculate";
import Dashboard from "~icons/material-symbols/dashboard";
import Menu from "~icons/material-symbols/menu";
import SignalCellular3Bar from "~icons/material-symbols/signal-cellular-3-bar";
import TrendingUp from "~icons/material-symbols/trending-up";
import WorkspacePremium from "~icons/material-symbols/workspace-premium";
import logoSmallImg from "@/assets/logo-small.webp";
import { DASHBOARD_SECTIONS } from "@/components/navigation/dashboard-sections.ts";
import { GuildPicker } from "@/components/navigation/guild-picker.tsx";
import { guildMetadataQueryOptions } from "@/routes/guilds/$guildId/-guild-metadata.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

const NAV_LINKS = [
	{ icon: Dashboard, label: "Dashboard", to: "/guilds" },
	{ icon: TrendingUp, label: "Levels", to: "/levels" },
	{ icon: Calculate, label: "Calculator", to: "/levels/calculator" },
	{ icon: SignalCellular3Bar, label: "Status", to: "/status" },
	{ icon: WorkspacePremium, label: "Premium", to: "/premium" },
] as const;

const DOCS_HREF = "/docs";

const DESKTOP_LINK_CLASSES = "rounded-xl px-2 py-1.5 text-sm transition-colors lg:px-3";
// Icons sit 20px into the row and labels 20px after them, which puts both on the server picker's icon and name
const MOBILE_LINK_CLASSES = "flex items-center gap-5 rounded-xl py-2.5 pr-3 pl-5 text-sm transition-colors";
const LINK_ACTIVE_CLASSES = "bg-default text-foreground";
const LINK_INACTIVE_CLASSES = "text-muted hover:bg-default hover:text-foreground";

function getActiveNavLink(pathname: string): string | undefined {
	return NAV_LINKS.filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`)).sort(
		(a, b) => b.to.length - a.to.length,
	)[0]?.to;
}

export function Navbar({ children }: PropsWithChildren) {
	const [menuOpen, setMenuOpen] = useState(false);
	const pathname = useLocation({ select: (location) => location.pathname });

	const guildId = /^\/guilds\/(\d+)/.exec(pathname)?.[1];
	const showDashboardLinks = !!guildId;
	// The dashboard's layout has loaded its guild once its match succeeds
	const loadedGuildId = useMatch({
		from: "/guilds/$guildId",
		select: (match) => (match.status === "success" ? match.params.guildId : undefined),
		shouldThrow: false,
	});
	const activeNavLink = getActiveNavLink(pathname);

	/* oxlint-disable react/set-state-in-effect, react/exhaustive-effect-dependencies -- close the mobile menu on navigation; no event to hook into, re-run only when the route changes */
	useEffect(() => {
		setMenuOpen(false);
	}, [pathname]);
	/* oxlint-enable react/set-state-in-effect, react/exhaustive-effect-dependencies */

	useEffect(() => {
		const mq = window.matchMedia("(min-width: 768px)");
		const handler = () => {
			if (mq.matches) setMenuOpen(false);
		};
		mq.addEventListener("change", handler);
		return () => mq.removeEventListener("change", handler);
	}, []);

	return (
		<>
			<header className="sticky top-0 z-50 border-b border-separator bg-background/80 backdrop-blur-lg">
				{/* The links are only centred once there is room for that and for the user's name on either side of them */}
				<div className="container mx-auto flex items-center justify-between gap-3 px-4 py-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
					<Link className="flex w-fit shrink-0 items-center gap-2.5" to="/">
						{/* The artwork has 5px of empty space on each side: the pull puts its ink on the page's edge line */}
						<img alt="Lurkr logo" className="-ml-1.5 size-9" height={36} src={logoSmallImg} width={36} />
						<span className="text-lg font-semibold">Lurkr</span>
					</Link>

					<nav className="hidden shrink-0 md:block">
						<ul className="flex items-center gap-0.5 lg:gap-1">
							{NAV_LINKS.map(({ label, to }) => (
								<li key={to}>
									<Link
										className={clsx(
											DESKTOP_LINK_CLASSES,
											activeNavLink === to ? LINK_ACTIVE_CLASSES : LINK_INACTIVE_CLASSES,
										)}
										to={to}
									>
										{label}
									</Link>
								</li>
							))}
							<li>
								<a className={clsx(DESKTOP_LINK_CLASSES, LINK_INACTIVE_CLASSES)} href={DOCS_HREF}>
									Docs
								</a>
							</li>
						</ul>
					</nav>

					<div className="flex min-w-0 items-center gap-3 md:justify-end">
						<div className="hidden min-w-0 md:block">{children}</div>

						{/* Pulled out by its own inset, so the icon ends on the page's edge line */}
						<Button
							aria-label="Open menu"
							className="-mr-3 md:hidden"
							isIconOnly
							onPress={() => setMenuOpen(true)}
							variant="ghost"
						>
							<Menu aria-hidden className="size-5" />
						</Button>
					</div>
				</div>
			</header>

			<Drawer.Backdrop isOpen={menuOpen} onOpenChange={setMenuOpen} variant="blur">
				<Drawer.Content placement="right">
					<Drawer.Dialog>
						<Drawer.CloseTrigger />
						{/* The heading starts on the icon column, like the section labels below it */}
						<Drawer.Header className="px-5">
							<Drawer.Heading>Menu</Drawer.Heading>
						</Drawer.Header>
						<Drawer.Body className="py-4">
							{showDashboardLinks && guildId ? (
								<>
									<p className="mb-2 px-5 text-xs font-medium tracking-wider text-muted uppercase">Dashboard</p>
									{loadedGuildId ? <DashboardGuildPicker guildId={loadedGuildId} /> : null}
									<DashboardMobileLinks guildId={guildId} />
									<Separator className="my-3" />
									<p className="mb-2 px-5 text-xs font-medium tracking-wider text-muted uppercase">Navigation</p>
								</>
							) : null}
							<MobileNavLinks activeNavLink={activeNavLink} />
						</Drawer.Body>
						<Drawer.Footer className="block">{children}</Drawer.Footer>
					</Drawer.Dialog>
				</Drawer.Content>
			</Drawer.Backdrop>
		</>
	);
}

function MobileNavLinks({ activeNavLink }: { activeNavLink: string | undefined }) {
	return (
		<ul className="flex flex-col gap-0.5">
			{NAV_LINKS.map(({ icon: Icon, label, to }) => (
				<li key={to}>
					<Link
						className={clsx(MOBILE_LINK_CLASSES, activeNavLink === to ? LINK_ACTIVE_CLASSES : LINK_INACTIVE_CLASSES)}
						to={to}
					>
						<Icon aria-hidden className="size-5 shrink-0" />
						{label}
					</Link>
				</li>
			))}
			<li>
				<a className={clsx(MOBILE_LINK_CLASSES, LINK_INACTIVE_CLASSES)} href={DOCS_HREF}>
					<AutoStories aria-hidden className="size-5 shrink-0" />
					Docs
				</a>
			</li>
		</ul>
	);
}

function DashboardGuildPicker({ guildId }: { guildId: Snowflake }) {
	const { data: guild } = useSuspenseQuery(guildMetadataQueryOptions(guildId));

	return guild ? <GuildPicker className="mb-2" guild={guild} /> : null;
}

function DashboardMobileLinks({ guildId }: { guildId: Snowflake }) {
	return (
		<ul className="flex flex-col gap-0.5">
			<li>
				<Link className={clsx(MOBILE_LINK_CLASSES, LINK_INACTIVE_CLASSES)} to="/guilds">
					<ArrowBackIos aria-hidden className="size-5 shrink-0" />
					Back
				</Link>
			</li>
			{DASHBOARD_SECTIONS.map(({ icon: Icon, label, to }) => (
				<li key={to}>
					<Link
						activeOptions={{ exact: true }}
						activeProps={{ className: LINK_ACTIVE_CLASSES }}
						className={MOBILE_LINK_CLASSES}
						inactiveProps={{ className: LINK_INACTIVE_CLASSES }}
						params={{ guildId }}
						to={to}
					>
						<Icon aria-hidden className="size-5 shrink-0" />
						{label}
					</Link>
				</li>
			))}
		</ul>
	);
}
