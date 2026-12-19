import { XP_CURVE_PRESETS, xpForLevel } from "@/modules/xp/xp-curve.ts";

const LEVEL = 32;
const PROGRESS = 0.585;
const LEVEL_XP = xpForLevel(XP_CURVE_PRESETS.lurkr, LEVEL);
const NEXT_LEVEL_XP = xpForLevel(XP_CURVE_PRESETS.lurkr, LEVEL + 1);
const XP = Math.round(LEVEL_XP + (NEXT_LEVEL_XP - LEVEL_XP) * PROGRESS);

const BAR = { height: 61, rx: 30.5, width: 1200, x: 375, y: 289 };

/** The card the bot answers `/rank` with, in its measures: 1600 by 400, whatever it is shown at. */
export function RankCard({ background, color }: { readonly background: string; readonly color: string }) {
	return (
		<svg
			aria-label={`Rank card of nightowl: rank 1, level ${LEVEL}, ${XP.toLocaleString("en")} XP`}
			className="h-auto w-full rounded-lg"
			fill="#fff"
			role="img"
			viewBox="0 0 1600 400"
		>
			<image height="400" href={background} width="1600" />

			<NightowlAvatar />

			<text fontSize="100" fontWeight="700" textAnchor="end" x="1570" y="99">
				<tspan fill="#faa61a" fontSize="72" fontWeight="400">
					RANK #1
				</tspan>
				<tspan dx="36">LEVEL {LEVEL}</tspan>
			</text>
			<text fontSize="74" x="376" y="263">
				nightowl
			</text>
			<text fontSize="42" opacity="0.8" textAnchor="end" x="1570" y="192">
				{(NEXT_LEVEL_XP - XP).toLocaleString("en")} XP left
			</text>
			<text fontSize="72" textAnchor="end" x="1570" y="263">
				{XP.toLocaleString("en")} XP
			</text>

			<rect {...BAR} fill="#23272a" />
			<rect {...BAR} className="transition-[fill]" style={{ fill: color }} width={BAR.width * PROGRESS} />
		</svg>
	);
}

function NightowlAvatar() {
	return (
		<svg height="300" viewBox="0 0 100 100" width="300" x="50" y="50">
			<rect fill="#24406e" height="100" rx="10" width="100" />
			<circle cx="72" cy="26" fill="#ffe87c" r="13" />
			<path d="M22 100V50q0-8-4-20q12 1 18 7q14-5 28 0q6-6 18-7q-4 12-4 20v50z" fill="#052344" />
			<path d="M34 100V82q16-14 32 0v18z" fill="#a5d3bf" />
			<circle cx="37" cy="54" fill="#f3fff9" r="13" />
			<circle cx="63" cy="54" fill="#f3fff9" r="13" />
			<circle cx="39" cy="54" fill="#052344" r="7" />
			<circle cx="61" cy="54" fill="#052344" r="7" />
			<circle cx="41.5" cy="51.5" fill="#fff" r="2.2" />
			<circle cx="63.5" cy="51.5" fill="#fff" r="2.2" />
			<path d="M50 59l6 6l-6 9l-6-9z" fill="#ff7077" />
		</svg>
	);
}
