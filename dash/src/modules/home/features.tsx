import { Typography } from "@heroui/react";
import { cardVariants, typographyVariants } from "@heroui/styles";
import clsx from "clsx";
import { type ComponentType, type ReactNode, type SVGProps, useId } from "react";
import Check from "~icons/gravity-ui/check";
import FaceSmile from "~icons/gravity-ui/face-smile";
import Flag from "~icons/gravity-ui/flag";
import Globe from "~icons/gravity-ui/globe";
import Megaphone from "~icons/gravity-ui/megaphone";
import PersonPlus from "~icons/gravity-ui/person-plus";
import PersonsLock from "~icons/gravity-ui/persons-lock";
import { CutHeading } from "@/components/cut-text.tsx";
import {
	ImportDemo,
	MessageDemo,
	MultipliersDemo,
	RankCardDemo,
	RoleRewardsDemo,
	TalkDemo,
} from "@/modules/home/feature-demos.tsx";

interface Feature {
	/** Shows the feature's result, to try out. */
	readonly demo: ComponentType;
	readonly description: ReactNode;
	readonly points: readonly ReactNode[];
	readonly title: string;
	/** The colour of the stage the demo is on. */
	readonly tone: "coral" | "mint" | "navy" | "yellow";
}

const FEATURES: readonly Feature[] = [
	{
		demo: TalkDemo,
		description:
			"Every message earns a random 15 to 40 XP. Only one message a minute counts, so a wall of spam is worth the same as a single “gm”.",
		points: [
			"You set the XP range, the wait and the curve.",
			"Leave out channels, roles or messages that start with a bot’s prefix.",
		],
		title: "Level up by talking",
		tone: "navy",
	},
	{
		demo: MessageDemo,
		description:
			"Write the level-up message yourself. Send it where the member was talking, to one channel, by direct message or not at all.",
		points: [
			"Pick which levels get a message: every fifth, a list, or only the ones with a reward.",
			"Show different text at a certain level, or send it as an embed.",
		],
		title: "Say it your way",
		tone: "coral",
	},
	{
		demo: RoleRewardsDemo,
		description:
			"Give up to three roles at any level on the free plan, ten with Ultimate. Each reward either stays or makes way for the next one.",
		points: [
			"Members who leave and come back can get their roles again.",
			"A separate role goes to whoever is first on the leaderboard.",
		],
		title: "Roles for showing up",
		tone: "yellow",
	},
	{
		demo: MultipliersDemo,
		description: "Speed up a quiet channel, a role or the whole server for a weekend. Multipliers multiply each other.",
		points: ["Five on the free plan, 25 with Ultimate.", "One multiplier can cover up to 30 channels or roles."],
		title: "Faster where it matters",
		tone: "mint",
	},
	{
		demo: RankCardDemo,
		description: (
			<>
				Members choose their own picture and bar colour. The card comes up with{" "}
				<Typography type="code">/rank</Typography>.
			</>
		),
		points: [
			"The server sets the starting colour. A member’s own choice wins.",
			<>
				Pictures are set with <Typography type="code">/background set</Typography>.
			</>,
		],
		title: "A rank card that’s theirs",
		tone: "navy",
	},
	{
		demo: ImportDemo,
		description: (
			<>
				Switching from MEE6? <Typography type="code">/import-xp</Typography> brings every member’s level and your role
				rewards across.
			</>
		),
		points: [
			"You can run it once an hour.",
			"Have your Polaris data as a JSON file? The support server imports it for you.",
		],
		title: "Nobody starts over",
		tone: "coral",
	},
];

/** What members see of Lurkr, each with something to try. */
export function Features() {
	return (
		<section className="container mx-auto flex flex-col gap-6 px-4 pt-16 lg:pt-24">
			<CutHeading as="h2" size={2}>
				What your members notice
			</CutHeading>

			{FEATURES.map((feature) => (
				<FeatureCard key={feature.title} {...feature} />
			))}
		</section>
	);
}

function FeatureCard({ demo: Demo, description, points, title, tone }: Feature) {
	const id = useId();

	return (
		<article aria-labelledby={id} className={cardVariants().base({ className: clsx("feature", `feature--${tone}`) })}>
			<div className="feature__words">
				<h3
					className={typographyVariants({ type: "h3" }).base({ className: "text-[clamp(1.7rem,2.4vw,2.2rem)]" })}
					id={id}
				>
					{title}
				</h3>
				<p className="max-w-[60ch]">{description}</p>
				<ul className="grid gap-2">
					{points.map((point, index) => (
						// oxlint-disable-next-line react/no-array-index-key -- a fixed list
						<li className="flex gap-2.5" key={index}>
							<Check aria-hidden className="mt-1.5 shrink-0" />
							<span>{point}</span>
						</li>
					))}
				</ul>
			</div>

			<div className="feature__stage">
				<Demo />
			</div>
		</article>
	);
}

interface Chore {
	readonly description: ReactNode;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly title: string;
}

const CHORES: readonly Chore[] = [
	{
		description: "Celebrates every hundredth member, or whatever step you set, and can give that person a role.",
		icon: Flag,
		title: "Milestones",
	},
	{
		description: (
			<>
				<Typography type="code">/predict</Typography> tells you when you’ll reach a member count, from how your server
				has grown.
			</>
		),
		icon: PersonPlus,
		title: "Member growth",
	},
	{
		description: "Pushes posts in announcement channels to the servers that follow them.",
		icon: Megaphone,
		title: "Auto-publishing",
	},
	{
		description: "Keeps one channel with all your emojis, and updates it when you add one.",
		icon: FaceSmile,
		title: "Emoji list",
	},
	{
		description:
			"Gives roles on join after a delay, so Discord’s verification still works, and limits how often a role can be pinged.",
		icon: PersonsLock,
		title: "Roles on join",
	},
	{
		description: "Your leaderboard gets its own address, and you decide who can open it.",
		icon: Globe,
		title: "Public leaderboard",
	},
];

/** What Lurkr does for whoever runs the server. */
export function Chores() {
	return (
		<section className="container mx-auto flex flex-col gap-8 px-4 pt-12 pb-20 lg:pb-28">
			<CutHeading as="h2" size={2}>
				And what you stop doing by hand
			</CutHeading>

			<ul className="grid gap-x-14 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
				{CHORES.map(({ description, icon: Icon, title }) => (
					<li className="nudge grid grid-cols-[1.75rem_minmax(0,1fr)] content-start gap-x-3 gap-y-2" key={title}>
						<Icon aria-hidden className="mt-0.5 size-6.5" />
						<h3 className={typographyVariants({ type: "h4" }).base()}>{title}</h3>
						<p className="col-start-2">{description}</p>
					</li>
				))}
			</ul>
		</section>
	);
}
