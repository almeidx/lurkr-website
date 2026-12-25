import type { OptionalResource } from "@/modules/dashboard/api.ts";
import type { LevelingExport } from "@/modules/dashboard/danger/api-types.ts";

/** What the page offers of a guild's leveling data export. */
export type LevelingExportState =
	/** The leveling system is off, which leaves nothing to export. */
	| { readonly status: "disabled" }
	| { readonly status: "ready"; readonly url: string }
	| { readonly status: "creating" }
	| { readonly status: "none" }
	/** There may be one or not: another can be created either way. */
	| { readonly status: "unreadable" };

export function levelingExportState(
	levelingSystemEnabled: boolean,
	levelingExport: OptionalResource<LevelingExport>,
	isCreating: boolean,
): LevelingExportState {
	if (!levelingSystemEnabled) {
		return { status: "disabled" };
	}

	if (levelingExport && levelingExport !== "unreadable") {
		return { status: "ready", url: levelingExport.url };
	}

	return { status: isCreating ? "creating" : (levelingExport ?? "none") };
}
