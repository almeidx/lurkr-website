import type { SelectorProps } from "@/components/form/multi-select.tsx";
import { ChannelSelector } from "@/modules/dashboard/channel-selector.tsx";
import { RoleSelector } from "@/modules/dashboard/role-selector.tsx";
import type { Channel, Role } from "@/utils/discord.ts";

/** What a setting is picked from: the guild's channels, or its roles. */
export type Targets = { readonly channels: Channel[] } | { readonly roles: Role[] };

/** Picks up to `max` of the guild's channels, or of its roles. */
export function TargetSelector(props: SelectorProps & Targets) {
	return "roles" in props ? <RoleSelector {...props} /> : <ChannelSelector {...props} />;
}
