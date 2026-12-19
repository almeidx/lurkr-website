import { Accordion } from "@heroui/react";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { CutHeading } from "@/components/cut-text.tsx";

/** The frequently asked questions of a page, each opening its answer. */
export function Faq({ questions }: { readonly questions: readonly FrequentQuestion[] }) {
	return (
		<section className="flex w-full flex-col items-start gap-6">
			<CutHeading as="h2" size={2}>
				Questions
			</CutHeading>

			<Accordion className="w-full" variant="surface">
				{questions.map(({ answer, icon: Icon, id, question }) => (
					<Accordion.Item id={id} key={question}>
						<Accordion.Heading>
							<Accordion.Trigger className="text-base font-bold">
								<div className="flex items-center gap-3 text-left">
									<Icon aria-hidden className="shrink-0 text-muted" />
									{question}
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body className="max-w-[70ch] text-base">{answer}</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
				))}
			</Accordion>
		</section>
	);
}

export interface FrequentQuestion {
	readonly answer: ReactNode;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	/** The item's id in the accordion, for a question that is linked to. */
	readonly id?: string;
	readonly question: string;
}
