import clsx from "clsx";
import type { PropsWithChildren } from "react";
import { Check } from "@/components/icons/mdi/check.tsx";
import { Close } from "@/components/icons/mdi/close.tsx";
import { ShowChart } from "@/components/icons/mdi/show-chart.tsx";
import { ItemStatusPopover } from "./-item-status-popover.tsx";

export function ItemStatus({ description, name, type }: ItemStatusProps) {
	return (
		<div className="flex min-w-80 items-center gap-4">
			<div
				className={clsx("relative size-9 rounded-xl", {
					"before:absolute before:inset-2 before:rounded-xl before:blur-lg after:absolute after:inset-0 after:rounded-xl after:bg-default":
						type !== "success",
					"before:bg-danger": type === "error",
					"before:bg-warning": type === "warning",
					"bg-default": type === "success",
				})}
			>
				<PopoverWrapper description={description}>
					{type === "success" ? (
						<Check className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-success" />
					) : type === "warning" ? (
						<ShowChart
							className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-warning"
							key={`warning-${name}`}
						/>
					) : type === "error" ? (
						<Close className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-danger-soft-foreground" />
					) : (
						<ShowChart
							className="absolute top-1/2 left-1/2 z-10 size-7 -translate-x-1/2 -translate-y-1/2 text-muted"
							key={`disabled-${name}`}
						/>
					)}
				</PopoverWrapper>
			</div>

			<p className="pr-6 font-semibold tracking-tighter">{name}</p>
		</div>
	);
}

function PopoverWrapper({
	children,
	description,
}: PropsWithChildren<{ readonly description: string | null | undefined }>) {
	return description ? (
		<ItemStatusPopover description={description}>{children}</ItemStatusPopover>
	) : (
		<span className="contents">{children}</span>
	);
}

export interface ItemStatusProps {
	readonly description?: string | null;
	readonly name: string;
	readonly type: "disabled" | "error" | "success" | "warning";
}
