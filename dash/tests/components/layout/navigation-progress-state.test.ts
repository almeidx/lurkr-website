import { describe, expect, it } from "vitest";
import {
	initialNavigationProgressState,
	navigationProgressReducer,
	type NavigationProgressState,
} from "@/components/layout/navigation-progress-state.ts";

const start = (state: NavigationProgressState) => navigationProgressReducer(state, { type: "started" });
const resolve = (state: NavigationProgressState) => navigationProgressReducer(state, { type: "resolved" });
const expire = (state: NavigationProgressState, of = state) =>
	navigationProgressReducer(state, { state: of, type: "expired" });

describe("navigationProgressReducer", () => {
	it("announces a slow navigation, then hides the bar once it is done", () => {
		const loading = start(initialNavigationProgressState);
		const announced = expire(loading);
		const done = resolve(announced);

		expect([loading, announced, done, expire(done)].map(({ status }) => status)).toEqual([
			"loading",
			"announced",
			"done",
			"idle",
		]);
	});

	it("never announces a navigation that resolves first", () => {
		const loading = start(initialNavigationProgressState);
		const done = resolve(loading);

		expect(done).toEqual({ status: "done" });
		expect(expire(done, loading)).toBe(done);
	});

	it("announces a navigation started after the announcement of the one it replaces", () => {
		const second = start(expire(start(initialNavigationProgressState)));

		expect(second).toEqual({ status: "loading" });
		expect(expire(second)).toEqual({ status: "announced" });
	});

	it("starts over for a navigation that replaces one not announced yet, whose timer no longer counts", () => {
		const first = start(initialNavigationProgressState);
		const second = start(first);

		expect(second).not.toBe(first);
		expect(expire(second, first)).toBe(second);
	});

	it("does not let the safety timeout of a replaced navigation hide the bar of the next one", () => {
		const announced = expire(start(initialNavigationProgressState));
		const second = expire(start(announced));

		expect(expire(second, announced)).toBe(second);
		expect(expire(second)).toBe(initialNavigationProgressState);
	});

	it("shows a navigation that starts while the bar of the last one is hiding", () => {
		const done = resolve(start(initialNavigationProgressState));
		const loading = start(done);

		expect(loading).toEqual({ status: "loading" });
		expect(expire(loading, done)).toBe(loading);
	});

	it("ignores the end of a navigation the bar is not showing", () => {
		const done = resolve(start(initialNavigationProgressState));

		expect(resolve(initialNavigationProgressState)).toBe(initialNavigationProgressState);
		expect(resolve(done)).toBe(done);
	});
});
