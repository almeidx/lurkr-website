import clsx from "clsx";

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

interface StatProps {
	readonly className?: string | undefined;
	readonly detail?: string | null | undefined;
	readonly label: string;
	readonly value: string;
}
