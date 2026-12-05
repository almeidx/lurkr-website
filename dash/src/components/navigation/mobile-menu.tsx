import { Drawer, Separator } from "@heroui/react";
import { Link, useMatch } from "@tanstack/react-router";
import clsx from "clsx";
import ArrowBackIos from "~icons/material-symbols/arrow-back-ios";
import AutoStories from "~icons/material-symbols/auto-stories";
import Calculate from "~icons/material-symbols/calculate";
import Dashboard from "~icons/material-symbols/dashboard";
import SignalCellular3Bar from "~icons/material-symbols/signal-cellular-3-bar";
import TrendingUp from "~icons/material-symbols/trending-up";
import WorkspacePremium from "~icons/material-symbols/workspace-premium";
import { DASHBOARD_SECTIONS } from "@/components/navigation/dashboard-sections.ts";
import { GuildPicker } from "@/components/navigation/guild-picker.tsx";
import { NavbarUserButton } from "@/components/navigation/navbar-user-button.tsx";
import {
	DOCS_HREF,
	LINK_ACTIVE_CLASSES,
	LINK_INACTIVE_CLASSES,
	NAV_LINKS,
	type NavLinkTarget,
} from "@/components/navigation/navbar.tsx";
import { MobileProfileMenu } from "@/components/navigation/profile.tsx";
import type { User } from "@/lib/auth.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";

const NAV_LINK_ICONS: Record<NavLinkTarget, typeof Dashboard> = {
	"/guilds": Dashboard,
	"/levels": TrendingUp,
	"/levels/calculator": Calculate,
	"/premium": WorkspacePremium,
	"/status": SignalCellular3Bar,
};

const MOBILE_LINK_CLASSES = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors";

export function MobileMenu({ activeNavLink, guildId, isOpen, onOpenChange, user }: MobileMenuProps) {
	const dashboard = useMatch({ from: "/guilds/$guildId", select: (match) => match.loaderData, shouldThrow: false });

	return (
		<Drawer.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} variant="blur">
			<Drawer.Content placement="right">
				<Drawer.Dialog>
					<Drawer.CloseTrigger />
					<Drawer.Header>
						<Drawer.Heading>Menu</Drawer.Heading>
					</Drawer.Header>
					<Drawer.Body className="py-4">
						{guildId ? (
							<>
								<p className="mb-2 px-3 text-xs font-medium tracking-wider text-muted uppercase">Dashboard</p>
								{dashboard ? <GuildPicker className="mb-2" guild={dashboard.guild} guilds={dashboard.guilds} /> : null}
								<DashboardMobileLinks guildId={guildId} />
								<Separator className="my-3" />
								<p className="mb-2 px-3 text-xs font-medium tracking-wider text-muted uppercase">Navigation</p>
							</>
						) : null}
						<MobileNavLinks activeNavLink={activeNavLink} />
					</Drawer.Body>
					<Drawer.Footer className="block">
						<NavbarUserButton signedIn={MobileProfileMenu} user={user} />
					</Drawer.Footer>
				</Drawer.Dialog>
			</Drawer.Content>
		</Drawer.Backdrop>
	);
}

function MobileNavLinks({ activeNavLink }: { activeNavLink: string | undefined }) {
	return (
		<ul className="flex flex-col gap-0.5">
			{NAV_LINKS.map(({ label, to }) => {
				const Icon = NAV_LINK_ICONS[to];

				return (
					<li key={to}>
						<Link
							className={clsx(MOBILE_LINK_CLASSES, activeNavLink === to ? LINK_ACTIVE_CLASSES : LINK_INACTIVE_CLASSES)}
							to={to}
						>
							<Icon aria-hidden className="size-5 shrink-0" />
							{label}
						</Link>
					</li>
				);
			})}
			<li>
				<a className={clsx(MOBILE_LINK_CLASSES, LINK_INACTIVE_CLASSES)} href={DOCS_HREF}>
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

interface MobileMenuProps {
	readonly activeNavLink: string | undefined;
	readonly guildId: Snowflake | undefined;
	readonly isOpen: boolean;
	readonly onOpenChange: (isOpen: boolean) => void;
	readonly user: Promise<User | null>;
}
