import { Button, toast } from "@heroui/react";
import { Link, useLocation } from "@tanstack/react-router";
import clsx from "clsx";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Menu from "~icons/material-symbols/menu";
import logoSmallImg from "@/assets/logo-small.webp";
import type * as MobileMenuModule from "@/components/navigation/mobile-menu.tsx";
import { NavbarUserButton } from "@/components/navigation/navbar-user-button.tsx";
import type { User } from "@/lib/auth.ts";

export const NAV_LINKS = [
	{ label: "Dashboard", to: "/guilds" },
	{ label: "Levels", to: "/levels" },
	{ label: "Calculator", to: "/levels/calculator" },
	{ label: "Status", to: "/status" },
	{ label: "Premium", to: "/premium" },
] as const;

export type NavLinkTarget = (typeof NAV_LINKS)[number]["to"];

export const DOCS_HREF = "/docs";

const DESKTOP_LINK_CLASSES = "rounded-xl px-2 py-1.5 text-sm transition-colors lg:px-3";
export const LINK_ACTIVE_CLASSES = "bg-default text-foreground";
export const LINK_INACTIVE_CLASSES = "text-muted hover:bg-default hover:text-foreground";

const importMobileMenu = async () => import("@/components/navigation/mobile-menu.tsx");

function prefetchMobileMenu() {
	// A failed prefetch is retried by the press that opens the menu
	importMobileMenu().catch(() => {});
}

// Signed-out visitors never download the profile menu. Server-rendered, it keeps its HTML until its code has loaded.
const ProfileButton = lazy(async () => ({
	default: (await import("@/components/navigation/profile.tsx")).ProfileButton,
}));

function LazyProfileButton(user: User) {
	// Without a boundary of its own, the sign-in button would stand in for it while its code loads
	return (
		<Suspense>
			<ProfileButton {...user} />
		</Suspense>
	);
}

function getActiveNavLink(pathname: string): string | undefined {
	return NAV_LINKS.filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`)).sort(
		(a, b) => b.to.length - a.to.length,
	)[0]?.to;
}

export function Navbar({ user }: { readonly user: Promise<User | null> }) {
	const [menuOpen, setMenuOpen] = useState(false);
	// The closed drawer renders nothing, so its code is only loaded when it is first opened. It is rendered once loaded
	// rather than suspending, which would hold back its reveal.
	const [mobileMenu, setMobileMenu] = useState<typeof MobileMenuModule | null>(null);
	const openRequest = useRef(0);
	const pathname = useLocation({ select: (location) => location.pathname });

	const guildId = /^\/guilds\/(\d+)/.exec(pathname)?.[1];
	const activeNavLink = getActiveNavLink(pathname);

	/* oxlint-disable react/set-state-in-effect, react/exhaustive-effect-dependencies -- close the mobile menu on navigation; no event to hook into, re-run only when the route changes */
	useEffect(() => {
		openRequest.current++;
		setMenuOpen(false);
	}, [pathname]);
	/* oxlint-enable react/set-state-in-effect, react/exhaustive-effect-dependencies */

	useEffect(() => {
		const mq = window.matchMedia("(min-width: 768px)");
		const handler = () => {
			if (mq.matches) {
				openRequest.current++;
				setMenuOpen(false);
			}
		};
		mq.addEventListener("change", handler);
		return () => mq.removeEventListener("change", handler);
	}, []);

	// A press only opens the menu if no navigation, switch to the desktop layout or later press happened while its code
	// was loading.
	async function openMenu() {
		const request = ++openRequest.current;

		let module: typeof MobileMenuModule;
		try {
			module = await importMobileMenu();
		} catch {
			if (request === openRequest.current) {
				toast.danger("Couldn't open the menu", { description: "Check your connection and try again." });
			}
			return;
		}

		setMobileMenu(module);
		if (request !== openRequest.current) {
			return;
		}
		setMenuOpen(true);
	}

	return (
		<>
			<header className="sticky top-0 z-50 border-b border-separator bg-background/80 backdrop-blur-lg">
				{/* The links are only centred once there is room for that and for the user's name on either side of them */}
				<div className="container mx-auto flex items-center justify-between gap-3 px-4 py-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
					<Link className="flex w-fit shrink-0 items-center gap-2.5" to="/">
						<img alt="Lurkr logo" className="size-9" height={36} src={logoSmallImg} width={36} />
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
						<div className="hidden min-w-0 md:block">
							<NavbarUserButton signedIn={LazyProfileButton} user={user} />
						</div>

						<Button
							aria-label="Open menu"
							className="md:hidden"
							onFocus={prefetchMobileMenu}
							onHoverStart={prefetchMobileMenu}
							onPress={() => void openMenu()}
							onPressStart={prefetchMobileMenu}
							variant="ghost"
						>
							<Menu aria-hidden className="size-5" />
						</Button>
					</div>
				</div>
			</header>

			{mobileMenu ? (
				<mobileMenu.MobileMenu
					activeNavLink={activeNavLink}
					guildId={guildId}
					isOpen={menuOpen}
					onOpenChange={setMenuOpen}
					user={user}
				/>
			) : null}
		</>
	);
}
