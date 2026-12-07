import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { miscellaneousSchema } from "@/routes/guilds/$guildId/miscellaneous/-schema.ts";
import { snowflakes } from "../../../../helpers/snowflakes.ts";

describe("miscellaneous schema", () => {
	it("parses the form's values", () => {
		const result = safeParse(miscellaneousSchema(false), {
			autoPublishChannels: ["123456789012345678", "223456789012345678"],
			storeCounts: true,
		});

		expect(result.output).toEqual({
			autoPublishChannels: ["123456789012345678", "223456789012345678"],
			storeCounts: true,
		});
	});

	it("limits a regular server to 5 auto-publish channels", () => {
		const values = (count: number) => ({ autoPublishChannels: snowflakes(count), storeCounts: false });

		expect(safeParse(miscellaneousSchema(false), values(5)).success).toBe(true);
		expect(safeParse(miscellaneousSchema(false), values(6)).success).toBe(false);
	});

	it("limits a premium server to 25 auto-publish channels", () => {
		const values = (count: number) => ({ autoPublishChannels: snowflakes(count), storeCounts: false });

		expect(safeParse(miscellaneousSchema(true), values(25)).success).toBe(true);
		expect(safeParse(miscellaneousSchema(true), values(26)).success).toBe(false);
	});

	it("reports too many channels under the field", () => {
		const result = safeParse(miscellaneousSchema(false), { autoPublishChannels: snowflakes(6), storeCounts: false });

		expect(result.issues?.map((issue) => issue.path?.map(({ key }) => key))).toEqual([["autoPublishChannels"]]);
	});
});
