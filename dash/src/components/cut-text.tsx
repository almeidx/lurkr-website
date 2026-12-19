import clsx from "clsx";
import type { CSSProperties } from "react";

/** Text in the cut lettering of the logo. `children` is a plain string, as its depth is drawn from a copy of it. */
export function CutText({ children }: { readonly children: string }) {
	return (
		<span className="cut" data-text={children}>
			<span>{children}</span>
		</span>
	);
}

/**
 * The first two levels of the site's headings, in cut lettering: `size` 1 for the title of a page, 2 for a part of it.
 * Below these, headings are HeroUI's `Typography`.
 */
export function CutHeading({ as: Heading, children, className, isCompact = false, size, ...props }: CutHeadingProps) {
	return (
		<Heading className={clsx(`cut-${size}`, isCompact && "cut-compact", className)} {...props}>
			<CutText>{children}</CutText>
		</Heading>
	);
}

interface CutHeadingProps {
	readonly as: "h1" | "h2" | "p";
	readonly children: string;
	readonly className?: string;
	readonly id?: string;
	/** For a page that is for working in, not for reading. */
	readonly isCompact?: boolean;
	readonly size: 1 | 2;
	readonly style?: CSSProperties;
	readonly suppressHydrationWarning?: boolean;
}
