import { Surface } from "@heroui/react";
import type { ReactNode } from "react";
import { CutHeading } from "@/components/cut-text.tsx";
import { ExternalLink } from "@/components/external-link.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";

export function LegalPage({ children, dated, lastModified, title }: LegalPageProps) {
	return (
		<main id="content" className="container mx-auto flex flex-col gap-8 px-4 py-12">
			<CutHeading as="h1" size={1}>
				{title}
			</CutHeading>

			<Surface className="w-full max-w-4xl rounded-3xl p-6 sm:p-10">
				<div className="prose max-w-[70ch] text-foreground lg:prose-lg prose-headings:font-heading prose-headings:font-extrabold prose-headings:text-foreground prose-headings:italic prose-a:text-foreground prose-strong:text-foreground prose-li:marker:text-muted">
					<p className="font-semibold">
						{dated}:{" "}
						{lastModified.toLocaleDateString("en-GB", {
							day: "numeric",
							month: "long",
							year: "numeric",
						})}
					</p>

					{children}
				</div>
			</Surface>
		</main>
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
