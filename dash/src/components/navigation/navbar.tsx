import { Button, Drawer, Separator } from "@heroui/react";
import { Link, useLocation } from "@tanstack/react-router";
import clsx from "clsx";
import { type PropsWithChildren, useEffect, useState } from "react";
import logoSmallImg from "@/assets/logo-small.webp";
import { ArrowBackIos } from "@/components/icons/mdi/arrow-back-ios.tsx";
import { AutoStories } from "@/components/icons/mdi/auto-stories.tsx";
import { Calculate } from "@/components/icons/mdi/calculate.tsx";
import { Dashboard } from "@/components/icons/mdi/dashboard.tsx";
import { Menu } from "@/components/icons/mdi/menu.tsx";
import { SignalCellular3Bar } from "@/components/icons/mdi/signal-cellular3-bar.tsx";
import { TrendingUp } from "@/components/icons/mdi/trending-up.tsx";
import { WorkspacePremium } from "@/components/icons/mdi/workspace-premium.tsx";
import { DASHBOARD_SECTIONS } from "@/components/navigation/dashboard-sections.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

const NAV_LINKS = [
	{ icon: Dashboard, label: "Dashboard", to: "/guilds" },
	{ icon: TrendingUp, label: "Levels", to: "/levels" },
	{ icon: Calculate, label: "Calculator", to: "/levels/calculator" },
	{ icon: SignalCellular3Bar, label: "Status", to: "/status" },
	{ icon: WorkspacePremium, label: "Premium", to: "/premium" },
] as const;

const DOCS_HREF = "/docs";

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
			<header className="sticky top-0 z-50 border-b border-white/10 bg-background/80 backdrop-blur-lg">
				<div className="container mx-auto flex items-center justify-between px-4 py-2.5 md:grid md:grid-cols-[1fr_auto_1fr]">
					<Link className="flex w-fit items-center gap-2.5" to="/">
						<img alt="Lurkr logo" className="size-9" height={36} src={logoSmallImg} width={36} />
						<span className="text-lg font-semibold">Lurkr</span>
					</Link>

					<nav className="hidden md:block">
						<ul className="flex items-center gap-1">
							{NAV_LINKS.map(({ label, to }) => (
								<li key={to}>
									<Link
										className={clsx(
											"rounded-lg px-3 py-1.5 text-sm transition-colors",
											activeNavLink === to
												? "bg-white/10 text-white"
												: "text-white/60 hover:bg-white/5 hover:text-white",
										)}
										to={to}
									>
										{label}
									</Link>
								</li>
							))}
							<li>
								<a
									className="rounded-lg px-3 py-1.5 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white"
									href={DOCS_HREF}
								>
									Docs
								</a>
							</li>
						</ul>
					</nav>

					<div className="flex items-center gap-3 md:justify-end">
						<div className="hidden md:block">{children}</div>

						<Button aria-label="Open menu" className="md:hidden" onPress={() => setMenuOpen(true)} variant="ghost">
							<Menu aria-hidden className="size-5" />
						</Button>
					</div>
				</div>
			</header>

			<Drawer.Backdrop isOpen={menuOpen} onOpenChange={setMenuOpen} variant="blur">
				<Drawer.Content placement="right">
					<Drawer.Dialog>
						<Drawer.CloseTrigger />
						<Drawer.Header>
							<Drawer.Heading>Menu</Drawer.Heading>
						</Drawer.Header>
						<Drawer.Body className="py-4">
							{showDashboardLinks && guildId ? (
								<>
									<p className="mb-2 px-3 text-xs font-medium tracking-wider text-white/40 uppercase">Dashboard</p>
									<DashboardMobileLinks guildId={guildId} />
									<Separator className="my-3" />
									<p className="mb-2 px-3 text-xs font-medium tracking-wider text-white/40 uppercase">Navigation</p>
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

const MOBILE_LINK_CLASSES = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors";
const MOBILE_LINK_ACTIVE_CLASSES = "bg-white/10 text-white";
const MOBILE_LINK_INACTIVE_CLASSES = "text-white/70 hover:bg-white/5 hover:text-white";

function MobileNavLinks({ activeNavLink }: { activeNavLink: string | undefined }) {
	return (
		<ul className="flex flex-col gap-0.5">
			{NAV_LINKS.map(({ icon: Icon, label, to }) => (
				<li key={to}>
					<Link
						className={clsx(
							MOBILE_LINK_CLASSES,
							activeNavLink === to ? MOBILE_LINK_ACTIVE_CLASSES : MOBILE_LINK_INACTIVE_CLASSES,
						)}
						to={to}
					>
						<Icon aria-hidden className="size-5 shrink-0" />
						{label}
					</Link>
				</li>
			))}
			<li>
				<a className={clsx(MOBILE_LINK_CLASSES, MOBILE_LINK_INACTIVE_CLASSES)} href={DOCS_HREF}>
					<AutoStories aria-hidden className="size-5 shrink-0" />
					Docs
				</a>
			</li>
		</ul>
	);
}

function DashboardMobileLinks({ guildId }: { guildId: Snowflake }) {
	return (
		<ul className="flex flex-col gap-0.5">
			<li>
				<Link className={clsx(MOBILE_LINK_CLASSES, MOBILE_LINK_INACTIVE_CLASSES)} to="/guilds">
					<ArrowBackIos aria-hidden className="size-5 shrink-0" />
					Back
				</Link>
			</li>
			{DASHBOARD_SECTIONS.map(({ icon: Icon, label, to }) => (
				<li key={to}>
					<Link
						activeOptions={{ exact: true }}
						activeProps={{ className: MOBILE_LINK_ACTIVE_CLASSES }}
						className={MOBILE_LINK_CLASSES}
						inactiveProps={{ className: MOBILE_LINK_INACTIVE_CLASSES }}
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
