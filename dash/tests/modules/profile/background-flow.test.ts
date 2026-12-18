import { describe, expect, it } from "vitest";
import {
	type BackgroundFlow,
	type BackgroundFlowEvent,
	backgroundFlowReducer,
	initialBackgroundFlow,
} from "@/modules/profile/background-flow.ts";
import { BACKGROUND_MAX_FILE_SIZE_MB } from "@/modules/profile/limits.ts";

const first = new File(["first"], "first.png", { type: "image/png" });
const second = new File(["second"], "second.png", { type: "image/png" });

function run(flow: BackgroundFlow, ...events: BackgroundFlowEvent[]) {
	return events.reduce(backgroundFlowReducer, flow);
}

describe("backgroundFlowReducer", () => {
	it("opens the crop step for a supported file", () => {
		expect(run(initialBackgroundFlow, { file: first, type: "filePicked" })).toEqual({
			error: null,
			file: first,
			status: "cropping",
		});
	});

	it("never opens the crop step for a rejected file", () => {
		const gif = new File(["gif"], "a.gif", { type: "image/gif" });
		const huge = new File([new Uint8Array(BACKGROUND_MAX_FILE_SIZE_MB * 1024 * 1024 + 1)], "huge.png", {
			type: "image/png",
		});

		expect(run(initialBackgroundFlow, { file: gif, type: "filePicked" })).toEqual({
			error: "Invalid file type. Supported: JPEG, PNG, WebP.",
			status: "idle",
		});
		expect(run(initialBackgroundFlow, { file: huge, type: "filePicked" })).toEqual({
			error: `File too large. Maximum size is ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`,
			status: "idle",
		});
	});

	it("ignores a dismissal while uploading or deleting", () => {
		const uploading: BackgroundFlow = { file: first, status: "uploading" };
		const deleting: BackgroundFlow = { status: "deleting" };

		expect(run(uploading, { type: "dismissed" })).toBe(uploading);
		expect(run(deleting, { type: "dismissed" })).toBe(deleting);
	});

	it("closes the crop dialog once its upload has finished", () => {
		expect(run({ file: first, status: "uploading" }, { type: "uploaded" })).toBe(initialBackgroundFlow);
	});

	it("ignores an upload that settles after its flow has ended", () => {
		const croppingSecond: BackgroundFlow = { error: null, file: second, status: "cropping" };

		for (const type of ["uploaded", "uploadFailed"] as const) {
			expect(run(croppingSecond, { type })).toBe(croppingSecond);
			expect(run(initialBackgroundFlow, { type })).toBe(initialBackgroundFlow);
		}
	});

	it("returns a failed upload to cropping the same file, where it can be retried", () => {
		const failed = run({ file: first, status: "uploading" }, { type: "uploadFailed" });

		expect(failed).toEqual({ error: "Failed to upload background.", file: first, status: "cropping" });
		expect(run(failed, { type: "uploadStarted" })).toEqual({ file: first, status: "uploading" });
	});

	it("keeps the delete confirmation open when the delete fails, and ignores one that settles late", () => {
		expect(run({ status: "deleting" }, { type: "deleteFailed" })).toEqual({ status: "confirmingDelete" });

		const cropping: BackgroundFlow = { error: null, file: first, status: "cropping" };
		expect(run(cropping, { type: "deleted" })).toBe(cropping);
	});

	it("opens one dialog at a time", () => {
		const cropping: BackgroundFlow = { error: null, file: first, status: "cropping" };
		const confirming: BackgroundFlow = { status: "confirmingDelete" };

		expect(run(cropping, { type: "deleteRequested" })).toBe(cropping);
		expect(run(confirming, { file: first, type: "filePicked" })).toBe(confirming);
	});
});
