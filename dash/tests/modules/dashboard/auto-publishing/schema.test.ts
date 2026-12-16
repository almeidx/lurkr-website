import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { autoPublishingSchema } from "../../../../src/modules/dashboard/auto-publishing/schema.ts";
import { snowflakes } from "../../../helpers/snowflakes.ts";

describe("auto-publishing schema", () => {
	it("parses the form's values", () => {
		const result = safeParse(autoPublishingSchema(false), {
			autoPublishChannels: ["123456789012345678", "223456789012345678"],
		});

		expect(result.output).toEqual({ autoPublishChannels: ["123456789012345678", "223456789012345678"] });
	});

	it("limits a regular server to 5 auto-publish channels", () => {
		const values = (count: number) => ({ autoPublishChannels: snowflakes(count) });

		expect(safeParse(autoPublishingSchema(false), values(5)).success).toBe(true);
		expect(safeParse(autoPublishingSchema(false), values(6)).success).toBe(false);
	});

	it("limits a premium server to 25 auto-publish channels", () => {
		const values = (count: number) => ({ autoPublishChannels: snowflakes(count) });

		expect(safeParse(autoPublishingSchema(true), values(25)).success).toBe(true);
		expect(safeParse(autoPublishingSchema(true), values(26)).success).toBe(false);
	});

	it("reports too many channels under the field", () => {
		const result = safeParse(autoPublishingSchema(false), { autoPublishChannels: snowflakes(6) });

		expect(result.issues?.map((issue) => issue.path?.map(({ key }) => key))).toEqual([["autoPublishChannels"]]);
	});
});
