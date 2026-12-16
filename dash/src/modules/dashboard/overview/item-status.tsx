import { Popover, Skeleton } from "@heroui/react";
import clsx from "clsx";
import { type ReactNode, useId } from "react";
import Check from "~icons/material-symbols/check";
import Close from "~icons/material-symbols/close";
import ShowChart from "~icons/material-symbols/show-chart";
import type { OverviewStatus } from "@/modules/dashboard/overview/overview-statuses.ts";

const ROW_CLASS_NAME = "flex w-full items-center gap-4 sm:w-auto sm:min-w-80";

export function ItemStatus({ status }: { readonly status: OverviewStatus }) {
	const { name, type } = status;
	const icon =
		type === "success" ? (
			<Check className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-success-soft-foreground" />
		) : type === "warning" ? (
			<ShowChart
				className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-warning-soft-foreground"
				key={`warning-${name}`}
			/>
		) : type === "error" ? (
			<Close className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-danger-soft-foreground" />
		) : (
			<ShowChart
				className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-muted"
				key={`disabled-${name}`}
			/>
		);

	return (
		<div className={ROW_CLASS_NAME}>
			<div
				className={clsx("relative size-9 rounded-xl", {
					"before:absolute before:inset-2 before:rounded-xl before:blur-lg after:absolute after:inset-0 after:rounded-xl after:bg-default":
						type !== "success",
					"before:bg-danger": type === "error",
					"before:bg-warning": type === "warning",
					"bg-default": type === "success",
				})}
			>
				{status.type === "success" ? (
					<span className="contents">{icon}</span>
				) : (
					<StatusDetails description={status.description}>{icon}</StatusDetails>
				)}
			</div>

			<p className="pr-6 text-sm font-medium">{name}</p>
		</div>
	);
}

export function ItemStatusSkeleton() {
	return (
		<div className={ROW_CLASS_NAME}>
			<Skeleton className="size-9 shrink-0 rounded-xl" />
			<Skeleton className="h-4 w-44 rounded-lg" />
		</div>
	);
}

function StatusDetails({ children, description }: { readonly children: ReactNode; readonly description: string }) {
	const descriptionId = useId();

	return (
		<Popover>
			<Popover.Trigger aria-label="Show status details" className="absolute inset-0 z-10 rounded-xl">
				{children}
			</Popover.Trigger>

			<Popover.Content>
				<Popover.Dialog aria-describedby={descriptionId} aria-label="Status details">
					<Popover.Arrow />
					<p className="max-w-[80vw] text-sm text-wrap" id={descriptionId}>
						{description}
					</p>
				</Popover.Dialog>
			</Popover.Content>
		</Popover>
	);
}
