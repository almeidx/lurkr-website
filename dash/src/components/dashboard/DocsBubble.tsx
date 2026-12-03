import { Tooltip, TooltipAnchor, TooltipProvider } from "@ariakit/react";
import Help from "~icons/material-symbols/help";

export function DocsBubble({ tooltip, path }: DocsBubblePropos) {
	if (!path.startsWith("/")) {
		throw new Error("The path must start with a slash");
	}

	const link = (
		<a href={`/docs${path}`} rel="noopener noreferrer" target="_blank">
			<span className="sr-only">Open documentation in a new tab</span>
			<Help aria-hidden className="ml-2 size-5 fill-icon-gradient-tertiary" />
		</a>
	);

	if (!tooltip) {
		return link;
	}

	return (
		<TooltipProvider showTimeout={100}>
			<TooltipAnchor>{link}</TooltipAnchor>

			<Tooltip className="max-w-prose rounded-lg border border-white/25 bg-darker px-3 py-2">{tooltip}</Tooltip>
		</TooltipProvider>
	);
}

interface DocsBubblePropos {
	readonly path: string;
	readonly tooltip: string;
}
