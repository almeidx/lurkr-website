import { Chip } from "@heroui/react";
import { type ReactNode, useEffect, useRef } from "react";
import { CutText } from "@/components/cut-text.tsx";
import { LurkrMark } from "@/components/lurkr-mark.tsx";
import { Time } from "@/utils/time.ts";

/** Pieces of what Lurkr puts in a server, beside the homepage's title. They can be picked up and thrown. */
export function HeroPieces() {
	return (
		<div aria-hidden className="relative isolate h-[min(34rem,58vh)] min-h-85 max-lg:h-85">
			<Piece className="w-[92%]" left={2} rotation={-3} top={4}>
				<LurkrMark className="h-auto w-full" shape="word" />
			</Piece>
			<Piece left={60} rotation={6} top={58}>
				<p className="cut-1 cut-compact">
					<CutText>+27 XP</CutText>
				</p>
			</Piece>
			<Piece left={64} rotation={-4} top={84}>
				<Chip className="gap-2 bg-paper px-4.5 py-2 text-lg font-bold text-navy shadow-md">
					<span className="size-3 rounded-full bg-[#8b7bff]" />
					Night Owl
				</Chip>
			</Piece>
			<Piece left={4} rotation={-6} top={68}>
				<Chip className="bg-navy px-4.5 py-2 text-lg font-bold text-white">Level 50</Chip>
			</Piece>
			<Piece left={28} rotation={3} top={80}>
				<p className="cut-2">
					<CutText>/rank</CutText>
				</p>
			</Piece>
		</div>
	);
}

function Piece({ children, className, left, rotation, top }: PieceProps) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => (ref.current ? makeThrowable(ref.current, rotation) : undefined), [rotation]);

	return (
		<div
			className={`piece ${className ?? ""}`}
			ref={ref}
			style={{ left: `${left}%`, top: `${top}%`, transform: `rotate(${rotation}deg)` }}
		>
			{children}
		</div>
	);
}

interface PieceProps {
	readonly children: ReactNode;
	readonly className?: string;
	/** In percent of the area the pieces are in. */
	readonly left: number;
	/** In degrees. */
	readonly rotation: number;
	readonly top: number;
}

// A spring with a little bounce, for something that was thrown: damping ratio 0.8, response 0.4s
const STIFFNESS = ((2 * Math.PI) / 0.4) ** 2;
const DAMPING = (4 * Math.PI * 0.8) / 0.4;
// How far a throw carries, in seconds of its speed
const CARRY = 0.5;
const MAX_TILT = 14;

let topLayer = 1;

interface Axis {
	position: number;
	target: number;
	velocity: number;
}

/** Follows the pointer one to one, and on release carries on at its speed to where it was heading, inside the parent. */
function makeThrowable(element: HTMLElement, rotation: number) {
	const x: Axis = { position: 0, target: 0, velocity: 0 };
	const y: Axis = { position: 0, target: 0, velocity: 0 };
	const listeners = new AbortController();
	const options = { signal: listeners.signal };
	let frame = 0;
	let grab: { left: number; time: number; top: number; x: number; y: number } | null = null;

	function draw() {
		const tilt = grab ? 0 : clamp(x.velocity / 120, -MAX_TILT, MAX_TILT);
		element.style.transform = `translate(${x.position}px, ${y.position}px) rotate(${rotation + tilt}deg) scale(${grab ? 1.05 : 1})`;
	}

	function settle() {
		let last = performance.now();

		function step(now: number) {
			const seconds = Math.min((now - last) / Time.Seconds, 1 / 30);
			last = now;

			for (const axis of [x, y]) {
				axis.velocity += (STIFFNESS * (axis.target - axis.position) - DAMPING * axis.velocity) * seconds;
				axis.position += axis.velocity * seconds;
			}

			const isResting = [x, y].every(
				({ position, target, velocity }) => Math.abs(velocity) < 5 && Math.abs(target - position) < 0.5,
			);

			if (isResting) {
				x.velocity = 0;
				y.velocity = 0;
			} else {
				frame = requestAnimationFrame(step);
			}

			draw();
		}

		frame = requestAnimationFrame(step);
	}

	element.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0) return;

			cancelAnimationFrame(frame);
			x.velocity = 0;
			y.velocity = 0;
			grab = {
				left: event.clientX - x.position,
				time: event.timeStamp,
				top: event.clientY - y.position,
				x: x.position,
				y: y.position,
			};
			// The piece that was held last is on top
			topLayer += 1;
			element.style.zIndex = String(topLayer);
			element.setPointerCapture(event.pointerId);
			draw();
		},
		options,
	);

	element.addEventListener(
		"pointermove",
		(event) => {
			if (!grab) return;

			x.position = event.clientX - grab.left;
			y.position = event.clientY - grab.top;

			const seconds = (event.timeStamp - grab.time) / Time.Seconds;
			if (seconds > 0) {
				// Smoothed, so that one jittery event at the end does not decide the throw
				x.velocity += ((x.position - grab.x) / seconds - x.velocity) * 0.4;
				y.velocity += ((y.position - grab.y) / seconds - y.velocity) * 0.4;
				grab.time = event.timeStamp;
				grab.x = x.position;
				grab.y = y.position;
			}

			draw();
		},
		options,
	);

	function release(event: PointerEvent) {
		const area = element.parentElement;
		if (!grab || !area) return;

		const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
		// A pointer that stopped before it let go throws nothing
		const isStill = event.timeStamp - grab.time > 80;
		grab = null;

		if (isCalm || isStill) {
			x.velocity = 0;
			y.velocity = 0;
		}

		x.target = clamp(
			x.position + x.velocity * CARRY,
			-element.offsetLeft - element.offsetWidth * 0.2,
			area.clientWidth - element.offsetLeft - element.offsetWidth * 0.8,
		);
		y.target = clamp(
			y.position + y.velocity * CARRY,
			-element.offsetTop,
			area.clientHeight - element.offsetTop - element.offsetHeight,
		);

		if (isCalm) {
			x.position = x.target;
			y.position = y.target;
			draw();
		} else {
			settle();
		}
	}

	element.addEventListener("pointerup", release, options);
	element.addEventListener("pointercancel", release, options);

	return () => {
		listeners.abort();
		cancelAnimationFrame(frame);
	};
}

function clamp(value: number, min: number, max: number) {
	return Math.min(Math.max(value, min), max);
}
