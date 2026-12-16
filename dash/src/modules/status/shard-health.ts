import type { ComponentType, SVGProps } from "react";
import CheckCircle from "~icons/material-symbols/check-circle";
import ErrorIcon from "~icons/material-symbols/error";
import Warning from "~icons/material-symbols/warning";
import type { ShardHealth } from "@/modules/status/shard-status.ts";

function shardsThat(count: number, total: number) {
	return `${count} of ${total} shards ${count === 1 ? "is" : "are"}`;
}

/** How a state reads and is coloured, wherever it shows: on a shard, on a server's lookup, and as the page's headline. */
export const SHARD_HEALTH = {
	offline: {
		color: "danger",
		dot: "bg-danger",
		headline: "Some servers are affected",
		icon: ErrorIcon,
		iconClassName: "text-danger",
		inServer:
			"Lurkr is offline in this server right now. It comes back on its own once the shard reconnects: nothing needs changing on your side.",
		label: "Offline",
		summary: (count, total) =>
			`${shardsThat(count, total)} offline, so Lurkr is unavailable in some servers. They come back on their own once they reconnect.`,
		text: "text-danger-soft-foreground",
	},
	online: {
		color: "success",
		dot: "bg-success",
		headline: "All systems operational",
		icon: CheckCircle,
		iconClassName: "text-success",
		inServer: "Lurkr is online and responding normally in this server.",
		label: "Online",
		summary: () => "Every shard is online and responding normally.",
		text: "text-muted",
	},
	slow: {
		color: "warning",
		dot: "bg-warning",
		headline: "Slower than usual",
		icon: Warning,
		iconClassName: "text-warning",
		inServer: "Lurkr is online in this server, but responding slower than usual.",
		label: "Slow",
		summary: (count, total) =>
			`${shardsThat(count, total)} responding slowly. Commands may take longer than usual in some servers.`,
		text: "text-warning-soft-foreground",
	},
} as const satisfies Record<ShardHealth, ShardHealthPresentation>;

interface ShardHealthPresentation {
	/** HeroUI's colour of the state. */
	readonly color: string;
	/** The background of the state's dot. */
	readonly dot: string;
	/** The page's headline when this is the worst state a shard is in. */
	readonly headline: string;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly iconClassName: string;
	/** What the state means for a server on such a shard. */
	readonly inServer: string;
	readonly label: string;
	/** Under the headline: `count` of the `total` shards are in this state. */
	summary(count: number, total: number): string;
	/** The colour of a shard's detail line. */
	readonly text: string;
}
