import { ProgressBar } from "@heroui/react";
import { useRouter } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useReducer } from "react";
import {
	initialNavigationProgressState,
	navigationProgressReducer,
	type NavigationProgressState,
} from "@/components/layout/navigation-progress-state.ts";

type Status = NavigationProgressState["status"];

const TRICKLE_TRANSITION = "width 8s cubic-bezier(0.1, 0.9, 0.2, 1), opacity 150ms ease-out var(--reveal-delay)";
const FINISH_TRANSITION = "width 200ms ease-out, opacity 300ms ease-out 120ms";
const HIDE_DELAY_MS = 450;
const REVEAL_DELAY_MS = 200;
const SAFETY_TIMEOUT_MS = 30_000;

/** How long each state lasts when nothing ends it first. */
const DURATION_MS: Record<Exclude<Status, "idle">, number> = {
	announced: SAFETY_TIMEOUT_MS - REVEAL_DELAY_MS,
	done: HIDE_DELAY_MS,
	loading: REVEAL_DELAY_MS,
};

// The same for both, so that the announcement does not animate the bar again
const LOADING_BAR: Bar = { style: { opacity: 1, transition: TRICKLE_TRANSITION }, value: 90 };

const BARS: Record<Status, Bar> = {
	announced: LOADING_BAR,
	done: { style: { opacity: 0, transition: FINISH_TRANSITION }, value: 100 },
	idle: { style: { opacity: 0, transition: "none" }, value: 0 },
	loading: LOADING_BAR,
};

export function NavigationProgress() {
	const router = useRouter();
	const [state, dispatch] = useReducer(navigationProgressReducer, initialNavigationProgressState);
	const bar = BARS[state.status];

	useEffect(() => {
		const unsubscribeStart = router.subscribe("onBeforeNavigate", ({ fromLocation, toLocation }) => {
			if (fromLocation?.pathname === toLocation.pathname && fromLocation.searchStr === toLocation.searchStr) {
				return;
			}

			dispatch({ type: "started" });
		});
		const unsubscribeEnd = router.subscribe("onResolved", () => {
			dispatch({ type: "resolved" });
		});

		return () => {
			unsubscribeStart();
			unsubscribeEnd();
		};
	}, [router]);

	useEffect(() => {
		if (state.status === "idle") return;

		const timer = setTimeout(() => dispatch({ state, type: "expired" }), DURATION_MS[state.status]);
		return () => clearTimeout(timer);
	}, [state]);

	return (
		<>
			{/* Hidden from assistive technology, which gets the delayed announcement below instead of a constant progress
			bar. ProgressBar does not forward `aria-hidden`, hence the wrapper. */}
			<div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-100000">
				<ProgressBar aria-label="Page loading" className="gap-0" value={bar.value}>
					<ProgressBar.Track className="h-0.5 overflow-visible rounded-none bg-transparent">
						<ProgressBar.Fill className="rounded-none shadow-[0_0_8px_var(--accent)]" style={bar.style} />
					</ProgressBar.Track>
				</ProgressBar>
			</div>
			<output className="sr-only">{state.status === "announced" ? "Loading page…" : null}</output>
		</>
	);
}

interface Bar {
	readonly style: CSSProperties;
	readonly value: number;
}
