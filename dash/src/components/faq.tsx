import { Accordion } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import type { ComponentType, ReactNode, SVGProps } from "react";

/** The frequently asked questions of a page, each opening its answer. */
export function Faq({ questions }: { readonly questions: readonly FrequentQuestion[] }) {
	return (
		<div className="flex w-full max-w-3xl flex-col items-center gap-6">
			<h2 className={typographyVariants({ align: "center", type: "h3" }).base({ className: "md:text-3xl" })}>
				Frequently Asked Questions
			</h2>

			<Accordion className="w-full">
				{questions.map(({ answer, icon: Icon, id, question }) => (
					<Accordion.Item id={id} key={question}>
						<Accordion.Heading>
							<Accordion.Trigger>
								<div className="flex items-center gap-3">
									<Icon className="text-muted" />
									{question}
								</div>
								<Accordion.Indicator />
							</Accordion.Trigger>
						</Accordion.Heading>
						<Accordion.Panel>
							<Accordion.Body>{answer}</Accordion.Body>
						</Accordion.Panel>
					</Accordion.Item>
				))}
			</Accordion>
		</div>
	);
}

export interface FrequentQuestion {
	readonly answer: ReactNode;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	/** The item's id in the accordion, for a question that is linked to. */
	readonly id?: string;
	readonly question: string;
}
