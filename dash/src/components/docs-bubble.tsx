import { Focusable, Tooltip } from "@heroui/react";
import Help from "~icons/material-symbols/help";

export function DocsBubble({ tooltip, path }: DocsBubbleProps) {
	return (
		<Tooltip delay={100}>
			<Focusable>
				<a
					className="ml-2 inline-flex shrink-0 rounded-full"
					href={`/docs${path}`}
					rel="noopener noreferrer"
					target="_blank"
				>
					<span className="sr-only">Open documentation in a new tab</span>
					<Help aria-hidden className="size-5 fill-icon-gradient-tertiary" />
				</a>
			</Focusable>

			<Tooltip.Content className="max-w-prose">{tooltip}</Tooltip.Content>
		</Tooltip>
	);
}

interface DocsBubbleProps {
	readonly path: DocsPath;
	readonly tooltip: string;
}

/** A page of the documentation, as its path under `/docs`. */
export type DocsPath = `/${string}`;

/** What a component takes to end its label with a `DocsBubble`: the path and its tooltip, or neither. */
export type DocsProps =
	| { readonly docsPath: DocsPath; readonly tooltip: string }
	| { readonly docsPath?: never; readonly tooltip?: never };
