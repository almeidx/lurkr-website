import { anySnowflake } from "@tests/helpers/arbitraries.ts";
import * as fc from "fast-check";
import { expect, it } from "vitest";
import {
	initialLookupSource,
	lookedUpGuildId,
	lookupGuildId,
	type LookupSource,
	settleLookupSource,
} from "@/modules/status/server-lookup-state.ts";

// Few servers, so that links and picks often name the same one
const anyStep = fc
	.uniqueArray(anySnowflake, { maxLength: 2, minLength: 2 })
	.chain((guildIds) =>
		fc.array(
			fc.oneof(
				fc.record({ hash: fc.constantFrom(...guildIds, "", "shards"), type: fc.constant("link" as const) }),
				fc.record({ guildId: fc.constantFrom(...guildIds, null), type: fc.constant("pick" as const) }),
			),
		),
	);

it("looks up what was picked or linked to last, and the URL names the same server", async () => {
	await fc.assert(
		fc.property(anyStep, (steps) => {
			let source: LookupSource = initialLookupSource;
			let hash = "";

			for (const step of steps) {
				if (step.type === "pick") {
					source = { guildId: step.guildId, hash, status: "picked" };
					// Until the hash has changed too
					expect(lookedUpGuildId(settleLookupSource(source, hash), hash)).toBe(step.guildId);
				}

				hash = step.type === "pick" ? (step.guildId ?? "") : step.hash;
				source = settleLookupSource(source, hash);

				expect(lookedUpGuildId(source, hash)).toBe(lookupGuildId(hash));
			}
		}),
	);
});
