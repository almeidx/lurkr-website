import type { TemplateRenderRequest } from "@/modules/dashboard/messages/preview/api-types.ts";

/** How the templates in a form's values are previewed: for an example value, such as a level, that can be changed. */
export interface PreviewTemplate<Values> {
	/** The example value the preview opens with. */
	defaultSample(values: Values): number;
	/** What the form's schema says of templates it would not save, each as "input: message". */
	issues?(values: Values): string[];
	/** The most the example value can be. */
	readonly maxSample?: number;
	/** What the API is asked to render for the example value `sample`. */
	request(values: Values, sample: number): TemplateRenderRequest;
	/** What the example value is, e.g. `"Level"`. */
	readonly sampleLabel: string;
}
