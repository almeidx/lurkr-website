import { describe, expect, it } from "vitest";
import {
	type BackgroundEvent,
	backgroundReducer,
	type BackgroundState,
	initialBackgroundState,
} from "@/modules/profile/background-state.ts";
import { BACKGROUND_MAX_FILE_SIZE_MB } from "@/modules/profile/limits.ts";

const first = new File(["first"], "first.png", { type: "image/png" });
const second = new File(["second"], "second.png", { type: "image/png" });

function run(state: BackgroundState, ...events: BackgroundEvent[]) {
	return events.reduce(backgroundReducer, state);
}

describe("backgroundReducer", () => {
	it("rejects a file that is not supported, until a supported one is picked", () => {
		const gif = new File(["gif"], "a.gif", { type: "image/gif" });
		const huge = new File([new Uint8Array(BACKGROUND_MAX_FILE_SIZE_MB * 1024 * 1024 + 1)], "huge.png", {
			type: "image/png",
		});

		const rejected = run(initialBackgroundState, { file: gif, type: "filePicked" });

		expect(rejected).toEqual({ error: "Invalid file type. Supported: JPEG, PNG, WebP.", status: "idle" });
		expect(run(rejected, { file: huge, type: "filePicked" })).toEqual({
			error: `File too large. Maximum size is ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`,
			status: "idle",
		});
		expect(run(rejected, { file: first, type: "filePicked" })).toEqual({
			error: null,
			file: first,
			status: "cropping",
		});
	});

	it("keeps its dialog while uploading or deleting, whatever the user does", () => {
		const states: BackgroundState[] = [{ file: first, status: "uploading" }, { status: "deleting" }];
		const events: BackgroundEvent[] = [
			{ type: "dismissed" },
			{ file: second, type: "filePicked" },
			{ type: "deleteRequested" },
		];

		for (const state of states) {
			for (const event of events) expect(run(state, event)).toBe(state);
		}
	});

	it("does not let a request that settles late close another file's dialog", () => {
		const croppingSecond: BackgroundState = { error: null, file: second, status: "cropping" };

		for (const type of ["uploaded", "uploadFailed", "refreshed", "deleted", "deleteFailed"] as const) {
			expect(run(croppingSecond, { type })).toBe(croppingSecond);
			expect(run(initialBackgroundState, { type })).toBe(initialBackgroundState);
		}
	});

	it("does not go back to the replaced background before the new one is read", () => {
		const refreshing = run({ file: first, status: "uploading" }, { type: "uploaded" });

		expect(refreshing).toEqual({ status: "refreshing" });
		expect(run(refreshing, { file: second, type: "filePicked" })).toBe(refreshing);
		expect(run(refreshing, { type: "refreshed" })).toBe(initialBackgroundState);
	});

	it("returns a failed upload to cropping the same file, where it can be retried", () => {
		const failed = run({ file: first, status: "uploading" }, { type: "uploadFailed" });

		expect(failed).toEqual({ error: "Failed to upload background.", file: first, status: "cropping" });
		expect(run(failed, { type: "uploadStarted" })).toEqual({ file: first, status: "uploading" });
	});

	it("asks again after a failed delete, and can then be dismissed", () => {
		const failed = run({ status: "deleting" }, { type: "deleteFailed" });

		expect(failed).toEqual({ status: "confirmingDelete" });
		expect(run(failed, { type: "dismissed" })).toBe(initialBackgroundState);
	});
});
