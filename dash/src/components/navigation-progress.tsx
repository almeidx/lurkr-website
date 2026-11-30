import { useRouter } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useState } from "react";

type Phase = "done" | "idle" | "loading";

const TRICKLE_TRANSITION = "width 8s cubic-bezier(0.1, 0.9, 0.2, 1), opacity 150ms ease-out var(--reveal-delay)";
const FINISH_TRANSITION = "width 200ms ease-out, opacity 300ms ease-out 120ms";
const HIDE_DELAY_MS = 450;
const REVEAL_DELAY_MS = 200;
const SAFETY_TIMEOUT_MS = 30_000;

const PHASE_STYLE: Record<Phase, CSSProperties> = {
	done: { opacity: 0, transition: FINISH_TRANSITION, width: "100%" },
	idle: { opacity: 0, transition: "none", width: "0%" },
	loading: { opacity: 1, transition: TRICKLE_TRANSITION, width: "90%" },
};

export function NavigationProgress() {
	const router = useRouter();
	const [phase, setPhase] = useState<Phase>("idle");
	const [announcing, setAnnouncing] = useState(false);

	useEffect(() => {
		const unsubscribeStart = router.subscribe("onBeforeNavigate", ({ fromLocation, toLocation }) => {
			if (fromLocation?.pathname === toLocation.pathname && fromLocation.searchStr === toLocation.searchStr) {
				return;
			}

			setAnnouncing(false);
			setPhase("loading");
		});
		const unsubscribeEnd = router.subscribe("onResolved", () => {
			setPhase((current) => (current === "loading" ? "done" : current));
		});

		return () => {
			unsubscribeStart();
			unsubscribeEnd();
		};
	}, [router]);

	useEffect(() => {
		const timers: ReturnType<typeof setTimeout>[] = [];

		if (phase === "loading") {
			timers.push(
				setTimeout(() => setAnnouncing(true), REVEAL_DELAY_MS),
				setTimeout(() => setPhase("idle"), SAFETY_TIMEOUT_MS),
			);
		} else if (phase === "done") {
			timers.push(setTimeout(() => setPhase("idle"), HIDE_DELAY_MS));
		}

		return () => {
			for (const timer of timers) {
				clearTimeout(timer);
			}
		};
	}, [phase]);

	return (
		<>
			<div
				aria-hidden
				className="pointer-events-none fixed top-0 left-0 z-100000 h-0.5 bg-primary shadow-[0_0_8px_var(--color-primary)]"
				style={PHASE_STYLE[phase]}
			/>
			<output className="sr-only">{announcing && phase === "loading" ? "Loading page…" : null}</output>
		</>
	);
}
