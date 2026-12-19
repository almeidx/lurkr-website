import { type CSSProperties, useId } from "react";

const letterR = (x: number) =>
	`M${x} 0h60c38 0 56 22 56 62c0 28-11 46-29 55l35 83h-54l-18-66v66h-50zm50 42v42h6c8 0 11-8 11-21s-3-21-11-21z`;

// Upright shapes on a 50-unit stem, which the drawing leans by 10 degrees like the headings
const SHAPES = {
	// The short form: L and U on top, K as two arms against the L, R lying flat, and the last cut of the second R
	icon: {
		box: "-104 -40 342 396",
		end: 230,
		fill: "M4 14h184v90h-184zM4 200h232v100h-232z",
		foot: [
			"M66 206h24l-18 45l18 49h-24l-10-32v-30z",
			"M106 214h78c24 0 36 7 36 23c0 13-9 20-24 22l30 41h-46l-24-36v36h-50zm48 17v14h16c6 0 9-2 9-7s-3-7-9-7z",
			"M232 214l34 86h-24z",
		],
		letters: [
			"M0 0h52v300h-52z",
			"M70 14h46v124c0 13 5 20 14 20s14-7 14-20v-124h46v126c0 36-23 56-60 56s-60-20-60-56z",
		],
	},
	// L U R K R: the L drops below the line, and its foot runs under the U
	word: {
		box: "-96 -52 742 366",
		end: 600,
		fill: "M4 0h550v200h-550zM4 224h190v38h-190z",
		foot: ["M68 224h104l18 38h-122z", "M188 224h12l26 38h-20z"],
		letters: [
			"M0-18h52v280h-52z",
			"M68 0h50v140c0 12 4 18 11 18s11-6 11-18v-140h50v142c0 38-22 60-61 60s-61-22-61-60z",
			letterR(206),
			"M342 0h50v78l26-78h54l-38 98l40 102h-54l-28-74v74h-50z",
			letterR(490),
		],
	},
} as const;

const PALETTES = {
	free: ["#ffe87c", "#ff7077"],
	max: ["#aad6c6", "#fa9079", "#74da9c"],
	ultimate: ["#a2fbec", "#f985ff", "#4d54fe"],
} as const;

const EDGE_OFFSETS = [0, 4, 9, 13];
const DEPTH_OFFSETS = [0, 2, 4, 6, 8, 10, 12, 14];

/** The logo, as the name or its short form, in the colours of a plan. Its edge takes the `--mark-edge` colour. */
export function LurkrMark({ className, label, palette = "free", shape = "icon", style }: LurkrMarkProps) {
	const id = useId();
	const { box, end, fill, foot, letters } = SHAPES[shape];
	const colors = PALETTES[palette];
	const isFree = palette === "free";
	const outline = [...letters, ...foot].join("");

	return (
		<svg
			aria-hidden={label ? undefined : true}
			aria-label={label}
			className={className}
			role={label ? "img" : undefined}
			style={style}
			viewBox={box}
		>
			<defs>
				{/* The free logo fades down its letters and along its foot, the paid ones from side to side */}
				<linearGradient
					gradientUnits={isFree ? undefined : "userSpaceOnUse"}
					id={id}
					x2={isFree ? 0 : end}
					y2={isFree ? 1 : 150}
				>
					<Stops colors={colors} />
				</linearGradient>
				<linearGradient id={`${id}-foot`}>
					<Stops colors={colors.toReversed()} />
				</linearGradient>
			</defs>

			<g fillRule="evenodd" strokeLinejoin="round" transform="skewX(-10)">
				<g fill="var(--mark-edge, #f3fff9)" stroke="var(--mark-edge, #f3fff9)" strokeWidth="52">
					{EDGE_OFFSETS.map((offset) => (
						<path d={outline + fill} fillRule="nonzero" key={offset} transform={`translate(${-offset} ${offset})`} />
					))}
				</g>
				<g fill="#052344" stroke="#052344" strokeWidth="9">
					{DEPTH_OFFSETS.map((offset) => (
						<path d={outline} key={offset} transform={`translate(${-offset} ${offset})`} />
					))}
				</g>
				<g fill={`url(#${id})`}>
					{letters.map((letter) => (
						<path d={letter} key={letter} />
					))}
				</g>
				<g fill={`url(#${id}${isFree ? "-foot" : ""})`}>
					{foot.map((part) => (
						<path d={part} key={part} />
					))}
				</g>
			</g>
		</svg>
	);
}

function Stops({ colors }: { readonly colors: readonly string[] }) {
	return colors.map((color, index) => (
		<stop key={color} offset={`${(index / (colors.length - 1)) * 100}%`} stopColor={color} />
	));
}

interface LurkrMarkProps {
	readonly className?: string;
	/** What the logo stands for. Without it, it is decoration. */
	readonly label?: string;
	readonly palette?: keyof typeof PALETTES;
	readonly shape?: keyof typeof SHAPES;
	readonly style?: CSSProperties;
}
