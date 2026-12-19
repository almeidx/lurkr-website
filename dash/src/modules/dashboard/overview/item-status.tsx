import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import type { ComponentType, SVGProps } from "react";
import Check from "~icons/gravity-ui/check";
import ChevronRight from "~icons/gravity-ui/chevron-right";
import Minus from "~icons/gravity-ui/minus";
import TriangleExclamation from "~icons/gravity-ui/triangle-exclamation";
import Xmark from "~icons/gravity-ui/xmark";
import type { OverviewStatus } from "@/modules/dashboard/overview/overview-statuses.ts";
import { dashboardSection } from "@/modules/dashboard/sections.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

// Each state has a word and an icon, so its colour is never all that tells it
const STATES: Record<OverviewStatus["type"], StatePresentation> = {
	disabled: { icon: Minus, iconClassName: "text-muted ring-[1.5px] ring-field-border ring-inset", label: "Off" },
	error: { icon: Xmark, iconClassName: "bg-[#ff9a9f] text-navy", label: "Not working" },
	success: { icon: Check, iconClassName: "bg-success text-success-foreground", label: "On" },
	warning: { icon: TriangleExclamation, iconClassName: "bg-warning text-warning-foreground", label: "Check this" },
};

/** One system of the server: its state, what is wrong with it, and the way to the page that sets it up. */
export function ItemStatus({ guildId, status }: { readonly guildId: Snowflake; readonly status: OverviewStatus }) {
	const { description, name, section, type } = status;
	const { icon: Icon, iconClassName, label } = STATES[type];

	return (
		<Link
			className="flex min-h-16 items-center gap-3 rounded-(--row-radius) bg-(--layer-row) px-3 py-2.5 transition-colors hover:bg-default"
			params={{ guildId }}
			to={dashboardSection(section).to}
		>
			<span className={clsx("flex size-9 shrink-0 items-center justify-center rounded-xl", iconClassName)}>
				<Icon aria-hidden className="size-5" />
			</span>

			<span className="min-w-0 flex-1">
				<span className="block font-bold">{name}</span>
				{description ? <span className="block text-sm text-muted">{description}</span> : null}
			</span>

			<span className={clsx("shrink-0 text-sm font-bold", type === "disabled" && "text-muted")}>{label}</span>
			<ChevronRight aria-hidden className="shrink-0 text-muted max-sm:hidden" />
		</Link>
	);
}

interface StatePresentation {
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly iconClassName: string;
	readonly label: string;
}
