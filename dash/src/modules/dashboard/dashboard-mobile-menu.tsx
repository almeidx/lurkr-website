import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useMatch } from "@tanstack/react-router";
import clsx from "clsx";
import ArrowBackIos from "~icons/material-symbols/arrow-back-ios";
import {
	LINK_ACTIVE_CLASSES,
	LINK_INACTIVE_CLASSES,
	MOBILE_LINK_CLASSES,
	MobileMenuHeading,
} from "@/components/layout/navbar.tsx";
import { guildMetadataQueryOptions } from "@/modules/dashboard/api.ts";
import { GuildPicker } from "@/modules/dashboard/guild-picker.tsx";
import { DASHBOARD_SECTIONS } from "@/modules/dashboard/sections.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

/**
 * The dashboard's menu for the navbar's mobile menu, which stands in for the sidebar on a small screen, or `null`
 * outside a guild's dashboard.
 */
export function useDashboardMobileMenu() {
	const guildId = useLocation({ select: (location) => /^\/guilds\/(\d+)/.exec(location.pathname)?.[1] });

	return guildId ? <DashboardMobileMenu guildId={guildId} /> : null;
}

function DashboardMobileMenu({ guildId }: { readonly guildId: Snowflake }) {
	// The dashboard's layout has loaded its guild once its match succeeds
	const loadedGuildId = useMatch({
		from: "/guilds/$guildId",
		select: (match) => (match.status === "success" ? match.params.guildId : undefined),
		shouldThrow: false,
	});

	return (
		<>
			<MobileMenuHeading>Dashboard</MobileMenuHeading>
			{loadedGuildId ? <DashboardGuildPicker guildId={loadedGuildId} /> : null}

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
		</>
	);
}

function DashboardGuildPicker({ guildId }: { readonly guildId: Snowflake }) {
	// Only what the layout loaded, which the cache can have dropped since: the menu then goes without the picker. The
	// navbar is outside the dashboard's boundaries, so a read that waits or fails here would replace the whole site.
	const { data: guild } = useQuery({ ...guildMetadataQueryOptions(guildId), enabled: false });

	return guild ? <GuildPicker className="mb-2" guild={guild} /> : null;
}
