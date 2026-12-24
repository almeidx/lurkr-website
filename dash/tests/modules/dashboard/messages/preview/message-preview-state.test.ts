import { onlineManager, QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import type { RenderedMessage } from "@/modules/dashboard/messages/preview/api-types.ts";
import { messagePreviewState } from "@/modules/dashboard/messages/preview/message-preview-state.ts";

const own: RenderedMessage = { content: "Level 6", embed: null };
const last: RenderedMessage = { content: "Level 5", embed: null };
const error = new Error("Too many requests");

// A query whose answers are given one by one, as the API would
function render() {
	const answers: PromiseWithResolvers<RenderedMessage>[] = [];
	const observer = new QueryObserver<RenderedMessage>(new QueryClient(), {
		enabled: false,
		queryFn: async () => {
			const answer = Promise.withResolvers<RenderedMessage>();
			answers.push(answer);
			return answer.promise;
		},
		queryKey: ["render"],
		retry: false,
	});
	observer.subscribe(() => {});

	return {
		ask() {
			const settled = observer.refetch();

			return {
				async answer(message: RenderedMessage) {
					answers.at(-1)?.resolve(message);
					await settled;
				},
				async refuse() {
					answers.at(-1)?.reject(error);
					await settled;
				},
			};
		},
		shown: (lastMessage: RenderedMessage | null, issues?: string[]) =>
			messagePreviewState({ issues, lastMessage, query: observer.getCurrentResult() }),
	};
}

describe("messagePreviewState", () => {
	afterEach(() => onlineManager.setOnline(true));

	it("keeps the last message while another loads, and when it fails", async () => {
		const { ask, shown } = render();

		const first = ask();
		expect(shown(null)).toEqual({ status: "loading" });
		expect(shown(last)).toEqual({ message: last, status: "replacing" });

		await first.refuse();
		expect(shown(null)).toEqual({ error, message: null, status: "failed" });
		expect(shown(last)).toEqual({ error, message: last, status: "failed" });

		const second = ask();
		expect(shown(null)).toEqual({ status: "loading" });
		expect(shown(last)).toEqual({ message: last, status: "replacing" });

		await second.answer(own);
		expect(shown(last)).toEqual({ message: own, status: "ready" });
	});

	it("does not take the last message for the one asked for while the request waits for the connection", () => {
		const { ask, shown } = render();

		onlineManager.setOnline(false);
		ask();
		expect(shown(last)).toEqual({ message: last, status: "replacing" });
	});

	it("does not take the message for an old one while it is asked for again, or when that fails", async () => {
		const { ask, shown } = render();
		await ask().answer(own);

		const refresh = ask();
		expect(shown(own)).toEqual({ message: own, status: "refreshing" });

		await refresh.refuse();
		expect(shown(own)).toEqual({ error, isRetrying: false, message: own, status: "refresh-failed" });

		const retry = ask();
		expect(shown(own)).toEqual({ error, isRetrying: true, message: own, status: "refresh-failed" });

		await retry.answer(own);
		expect(shown(own)).toEqual({ message: own, status: "ready" });
	});

	it("shows the issues of the templates over any answer, and only when there are some", async () => {
		const { ask, shown } = render();
		const issues = ["url: Invalid URL"];

		expect(shown(null, issues)).toEqual({ issues, status: "issues" });
		await ask().refuse();
		expect(shown(last, issues)).toEqual({ issues, status: "issues" });
		await ask().answer(own);
		expect(shown(own, issues)).toEqual({ issues, status: "issues" });
		expect(shown(own, [])).toEqual({ message: own, status: "ready" });
	});
});
