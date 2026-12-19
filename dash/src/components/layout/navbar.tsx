import { Button, Drawer, Separator } from "@heroui/react";
import { Link, useLocation } from "@tanstack/react-router";
import clsx from "clsx";
import { type ReactNode, useEffect, useState } from "react";
import Bars from "~icons/gravity-ui/bars";
import BookOpen from "~icons/gravity-ui/book-open";
import Calculator from "~icons/gravity-ui/calculator";
import ChartLineArrowUp from "~icons/gravity-ui/chart-line-arrow-up";
import LayoutCells from "~icons/gravity-ui/layout-cells";
import Signal from "~icons/gravity-ui/signal";
import Star from "~icons/gravity-ui/star";
import { LurkrMark } from "@/components/lurkr-mark.tsx";

const NAV_LINKS = [
	{ icon: LayoutCells, label: "Dashboard", to: "/guilds" },
	{ icon: ChartLineArrowUp, label: "Levels", to: "/levels" },
	{ icon: Calculator, label: "Calculator", to: "/levels/calculator" },
	{ icon: Signal, label: "Status", to: "/status" },
	{ icon: Star, label: "Premium", to: "/premium" },
] as const;

const DOCS_HREF = "/docs";

const DESKTOP_LINK_CLASSES = "flex min-h-11 items-center rounded-full px-3 font-bold transition-colors lg:px-3.5";
// A row of the mobile menu, for what is slotted into it too. Icons sit 20px into the row and labels 20px after them,
// which puts both on the server picker's icon and name
export const MOBILE_LINK_CLASSES =
	"flex min-h-11 items-center gap-5 rounded-2xl py-2 pr-3 pl-5 font-semibold transition-colors";
export const LINK_ACTIVE_CLASSES = "bg-accent text-accent-foreground";
export const LINK_INACTIVE_CLASSES = "text-foreground hover:bg-default";

function getActiveNavLink(pathname: string): string | undefined {
	return NAV_LINKS.filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`)).sort(
		(a, b) => b.to.length - a.to.length,
	)[0]?.to;
}

/**
 * The site's header. `children` is the user's button, at the end of the header and at the bottom of the mobile menu.
 * `menu` is the menu of the section of the site the page is in, if it has one: it goes above the site's links in the
 * mobile menu.
 */
export function Navbar({ children, menu }: NavbarProps) {
	const [menuOpen, setMenuOpen] = useState(false);
	const pathname = useLocation({ select: (location) => location.pathname });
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
			<header className="sticky top-0 z-50 bg-background/90 backdrop-blur-lg contrast-more:bg-background">
				{/* The links are only centred once there is room for that and for the user's name on either side of them */}
				<div className="container mx-auto flex items-center justify-between gap-3 px-4 py-2 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
					<Link className="w-fit shrink-0 rounded-xl" to="/">
						<LurkrMark className="h-auto w-28" label="Lurkr home" shape="word" />
					</Link>

					<nav aria-label="Main" className="hidden shrink-0 md:block">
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
							<Bars aria-hidden className="size-5" />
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
							{menu ? (
								<>
									{menu}
									<Separator className="my-3" />
									<MobileMenuHeading>Navigation</MobileMenuHeading>
								</>
							) : null}
							<nav aria-label="Main">
								<MobileNavLinks activeNavLink={activeNavLink} />
							</nav>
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
					<BookOpen aria-hidden className="size-5 shrink-0" />
					Docs
				</a>
			</li>
		</ul>
	);
}

/** The name of a group of rows of the mobile menu, starting on the icon column. */
export function MobileMenuHeading({ children }: { readonly children: ReactNode }) {
	return <p className="mb-2 px-5 text-sm font-bold text-muted">{children}</p>;
}

interface NavbarProps {
	readonly children: ReactNode;
	readonly menu?: ReactNode;
}
