import clsx from "clsx";
import type { ReactNode } from "react";
import { changeFormat } from "@/modules/dashboard/growth/format.ts";

/** One labelled number of a `dl`. */
export function Stat({ className, detail, label, value }: StatProps) {
	return (
		<div className="flex min-w-0 flex-col gap-1">
			<dt className="text-sm text-muted">{label}</dt>
			<dd className={clsx("text-2xl font-semibold tabular-nums", className)}>{value}</dd>
			{detail && <dd className="text-sm text-muted">{detail}</dd>}
		</div>
	);
}

/** A change in members, green when they grew and red when they shrank. `null` is a change nothing was recorded for. */
export function ChangeStat({ change, detail, label }: ChangeStatProps) {
	if (change === null) {
		return <Stat detail={detail} label={label} value="Unknown" />;
	}

	return (
		<Stat
			className={clsx(change > 0 && "text-success-soft-foreground", change < 0 && "text-danger-soft-foreground")}
			detail={detail}
			label={label}
			value={changeFormat.format(change)}
		/>
	);
}

interface StatProps {
	readonly className?: string | undefined;
	readonly detail?: ReactNode;
	readonly label: string;
	readonly value: ReactNode;
}

interface ChangeStatProps {
	readonly change: number | null;
	readonly detail: string;
	readonly label: string;
}
