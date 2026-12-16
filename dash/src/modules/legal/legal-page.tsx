import type { ReactNode } from "react";
import { ExternalLink } from "@/components/external-link.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";

export function LegalPage({ children, dated, lastModified, title }: LegalPageProps) {
	return (
		<div className="mx-auto prose mt-5 px-4 text-muted md:px-0 lg:prose-lg prose-headings:text-foreground prose-a:text-link prose-strong:text-foreground prose-li:marker:text-muted">
			<h1>{title}</h1>

			<p>
				{dated}:{" "}
				{lastModified.toLocaleDateString("en-GB", {
					day: "numeric",
					month: "long",
					year: "numeric",
				})}
			</p>

			<main>{children}</main>
		</div>
	);
}

/** How to reach us, ending the sentence it is in: "… contact us at …". */
export function ContactDetails() {
	return (
		<>
			at <a href="mailto:admin@lurkr.gg">admin@lurkr.gg</a> or via a Direct Message in{" "}
			<ExternalLink href={SUPPORT_SERVER_INVITE}>Discord</ExternalLink>.
		</>
	);
}

interface LegalPageProps {
	readonly children: ReactNode;
	/** What the date is of: "Last modified". */
	readonly dated: string;
	readonly lastModified: Date;
	readonly title: string;
}
