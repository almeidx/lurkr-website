import { typographyVariants } from "@heroui/styles";
import { useSuspenseQuery } from "@tanstack/react-query";
import TriangleExclamationFill from "~icons/gravity-ui/triangle-exclamation-fill";
import { statusQueryOptions } from "@/modules/status/api.ts";
import { ShardsContainer } from "@/modules/status/shards-container.tsx";
import { StatusFrame } from "@/modules/status/status-page-skeleton.tsx";

export function StatusPage() {
	const { data } = useSuspenseQuery(statusQueryOptions());

	return (
		<StatusFrame>
			{data ? (
				<ShardsContainer shards={data.shards} />
			) : (
				<div className="flex items-start gap-4">
					<TriangleExclamationFill aria-hidden className="size-10 shrink-0 text-warning-soft-foreground" />
					<div>
						<h2 className={typographyVariants({ type: "h2" }).base()}>The bot is unreachable</h2>
						<p className="text-lg">We are having trouble connecting to the bot API.</p>
					</div>
				</div>
			)}
		</StatusFrame>
	);
}
