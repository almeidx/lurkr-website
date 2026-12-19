import {
	Avatar,
	Button,
	Card,
	Chip,
	ColorSwatchPicker,
	Description,
	Input,
	Label,
	ProgressBar,
	Radio,
	RadioGroup,
	Slider,
	Switch,
	TextField,
} from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import clsx from "clsx";
import { type CSSProperties, type ReactNode, useState } from "react";
import Check from "~icons/gravity-ui/check";
import PaperPlane from "~icons/gravity-ui/paper-plane";
import Discord from "~icons/simple-icons/discord";
import auroraImg from "@/assets/rank-backgrounds/aurora.svg";
import cityImg from "@/assets/rank-backgrounds/city.svg";
import forestImg from "@/assets/rank-backgrounds/forest.svg";
import plainImg from "@/assets/rank-backgrounds/plain.svg";
import sunsetImg from "@/assets/rank-backgrounds/sunset.svg";
import { CutText } from "@/components/cut-text.tsx";
import { ExternalLink } from "@/components/external-link.tsx";
import { LurkrMark } from "@/components/lurkr-mark.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import { RankCard } from "@/modules/home/rank-card.tsx";
import { XP_CURVE_PRESETS, xpForLevel } from "@/modules/xp/xp-curve.ts";

const CURVE = XP_CURVE_PRESETS.lurkr;
const MIN_XP = 15;
const MAX_XP = 40;

function levelForXp(xp: number) {
	let level = 0;
	while (xpForLevel(CURVE, level + 1) <= xp) level++;
	return level;
}

const DEMO_CARD_CLASS_NAME = "gap-4 p-5 sm:p-6";

const REPLIES = [
	"who’s up for a round later?",
	"that clip is unreal",
	"ok, one more game",
	"brb, food",
	"found the bug, it was me",
	"same time tomorrow?",
];
const SHOWN_MESSAGES = 3;

interface ChatMessage {
	readonly author: string;
	readonly content: ReactNode;
	readonly earned?: number;
	readonly id: number;
}

export function TalkDemo() {
	const [xp, setXp] = useState(730);
	const [messages, setMessages] = useState<readonly ChatMessage[]>([
		{ author: "softserve", content: "gm", id: 0 },
		{ author: "you", content: "gm, day two of no sleep", id: 1 },
	]);

	const level = levelForXp(xp);
	const start = xpForLevel(CURVE, level);
	const needed = xpForLevel(CURVE, level + 1) - start;

	function send() {
		const earned = MIN_XP + Math.floor(Math.random() * (MAX_XP - MIN_XP + 1));
		const newLevel = levelForXp(xp + earned);
		const id = messages.at(-1)!.id + 1;

		const added: ChatMessage[] = [{ author: "you", content: REPLIES[id % REPLIES.length], earned, id }];
		if (newLevel > level) {
			added.push({
				author: "Lurkr",
				content: (
					<>
						<Mention>@you</Mention> has leveled up to <strong>level {newLevel}</strong>!
					</>
				),
				id: id + 1,
			});
		}

		setXp(xp + earned);
		setMessages([...messages, ...added].slice(-SHOWN_MESSAGES));
	}

	return (
		<Card className={DEMO_CARD_CLASS_NAME}>
			<ul aria-live="polite" className="flex min-h-46 flex-col justify-end gap-3.5">
				{messages.map((message) => (
					<ChatLine key={message.id} {...message} />
				))}
			</ul>

			<ProgressBar value={((xp - start) / needed) * 100} valueLabel={`${xp - start} of ${needed} XP`}>
				<Label>Level {level}</Label>
				<ProgressBar.Output className="tabular-nums" />
				<ProgressBar.Track>
					<ProgressBar.Fill />
				</ProgressBar.Track>
			</ProgressBar>

			<Button onPress={send}>
				<PaperPlane aria-hidden />
				Send a message
			</Button>
		</Card>
	);
}

const TEMPLATE_VALUES: Record<string, string> = {
	"{level}": "33",
	"{user}": "@nightowl",
	"{xp}": xpForLevel(CURVE, 33).toLocaleString("en"),
};

export function MessageDemo() {
	const [template, setTemplate] = useState("GG {user}, you reached level {level}!");
	const parts = template.split(/(\{(?:level|user|xp)\})/);

	return (
		<Card className={DEMO_CARD_CLASS_NAME}>
			<TextField maxLength={120} onChange={setTemplate} value={template}>
				<Label>Level-up message</Label>
				<Input variant="secondary" />
				<Description>
					{"{user}"}, {"{level}"} and {"{xp}"} fill themselves in.
				</Description>
			</TextField>

			<ul aria-live="polite" className="min-h-18 border-t border-separator pt-4">
				<ChatLine
					author="Lurkr"
					content={
						template.trim()
							? parts.map((part, index) =>
									part === "{user}" ? (
										// oxlint-disable-next-line react/no-array-index-key -- the parts have no other identity
										<Mention key={index}>{TEMPLATE_VALUES[part]}</Mention>
									) : (
										(TEMPLATE_VALUES[part] ?? part)
									),
								)
							: "…"
					}
				/>
			</ul>
		</Card>
	);
}

const ROLE_REWARDS = [
	{ color: "#3fb950", level: 10, name: "Beta Access" },
	{ color: "#f2a03d", level: 25, name: "Veteran" },
	{ color: "#8b7bff", level: 50, name: "Night Owl" },
];

const listFormat = new Intl.ListFormat("en");

export function RoleRewardsDemo() {
	const [level, setLevel] = useState(27);
	const earned = ROLE_REWARDS.filter((reward) => level >= reward.level);
	const next = ROLE_REWARDS.find((reward) => level < reward.level);

	return (
		<Card className={DEMO_CARD_CLASS_NAME}>
			<Slider maxValue={60} minValue={1} onChange={(value) => setLevel(value as number)} value={level}>
				<Label>A member’s level</Label>
				<Slider.Output className="tabular-nums" />
				<Slider.Track>
					<Slider.Fill />
					<Slider.Thumb />
				</Slider.Track>
			</Slider>

			<ul className="flex flex-wrap gap-2">
				{ROLE_REWARDS.map((reward) => {
					const has = level >= reward.level;

					return (
						<li key={reward.name}>
							<Chip
								className={clsx("gap-2", !has && "bg-transparent text-muted ring ring-field-border ring-inset")}
								size="lg"
							>
								<span
									className={clsx("size-3 rounded-full", has ? "bg-(--role)" : "ring-2 ring-(--role) ring-inset")}
									style={{ "--role": reward.color } as CSSProperties}
								/>
								{reward.name}, level {reward.level}
							</Chip>
						</li>
					);
				})}
			</ul>

			<p aria-live="polite" className="min-h-12">
				{earned.length ? `Has ${listFormat.format(earned.map(({ name }) => name))}.` : "No roles yet."}
				{next ? ` ${next.name} comes in ${next.level - level} level${next.level - level === 1 ? "" : "s"}.` : null}
			</p>
		</Card>
	);
}

const MULTIPLIERS = [
	{ label: "The whole server", value: 1.5 },
	{ label: "#suggestions", value: 2 },
	{ label: "Server boosters", value: 1.75 },
];
const MULTIPLIED_XP = 20;

export function MultipliersDemo() {
	const [active, setActive] = useState<readonly number[]>([1.5, 2]);
	const product = active.reduce((total, value) => total * value, 1);

	return (
		<Card className={clsx(DEMO_CARD_CLASS_NAME, "sm:flex-row sm:items-center sm:justify-between")}>
			<div className="flex flex-col gap-4">
				{MULTIPLIERS.map(({ label, value }) => (
					<Switch
						isSelected={active.includes(value)}
						key={label}
						onChange={(isOn) => setActive(isOn ? [...active, value] : active.filter((other) => other !== value))}
					>
						<Switch.Content>
							<Switch.Control>
								<Switch.Thumb />
							</Switch.Control>
							<span className="text-base">
								{label}, ×{value}
							</span>
						</Switch.Content>
					</Switch>
				))}
			</div>

			<div aria-live="polite" className="flex min-w-42 flex-col items-center gap-2 text-center">
				<p className="cut-2">
					<CutText>{`×${formatDecimal(product)}`}</CutText>
				</p>
				<p>
					A {MULTIPLIED_XP} XP message earns {formatDecimal(MULTIPLIED_XP * product)} XP.
				</p>
			</div>
		</Card>
	);
}

function formatDecimal(value: number) {
	return value.toLocaleString("en", { maximumFractionDigits: 2 });
}

const BAR_COLORS = [
	{ color: "#FF7077", name: "Coral" },
	{ color: "#FFE87C", name: "Yellow" },
	{ color: "#A5D3BF", name: "Mint" },
	{ color: "#F985FF", name: "Pink" },
	{ color: "#7AA7FF", name: "Blue" },
	{ color: "#BEBEBE", name: "Grey" },
];

const BACKGROUNDS = [
	{ name: "Forest at night", src: forestImg },
	{ name: "Sunset", src: sunsetImg },
	{ name: "Aurora", src: auroraImg },
	{ name: "City", src: cityImg },
	{ name: "No picture", src: plainImg },
];

export function RankCardDemo() {
	const [background, setBackground] = useState(BACKGROUNDS[0]!.src);
	const [color, setColor] = useState(BAR_COLORS[0]!.color);

	return (
		<Card className={DEMO_CARD_CLASS_NAME}>
			<RankCard background={background} color={color} />

			<RadioGroup onChange={setBackground} value={background}>
				<Label>Picture</Label>

				<div className="mt-2 grid grid-cols-5 gap-2.5">
					{BACKGROUNDS.map(({ name, src }) => (
						<Radio
							aria-label={name}
							className="mt-0 h-12 w-full rounded-lg ring-offset-2 ring-offset-surface data-[selected=true]:ring-3 data-[selected=true]:ring-accent"
							key={name}
							value={src}
						>
							<Radio.Content className="size-full rounded-lg data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-6 data-[focus-visible=true]:outline-focus data-[focus-visible=true]:outline-solid">
								<img alt="" className="size-full rounded-lg object-cover" src={src} />
							</Radio.Content>
						</Radio>
					))}
				</div>
			</RadioGroup>

			<div className="flex flex-col gap-2">
				<p className="label" id="bar-color">
					Bar colour
				</p>
				<ColorSwatchPicker
					aria-labelledby="bar-color"
					onChange={(value) => setColor(value.toString("hex").toUpperCase())}
					size="lg"
					value={color}
				>
					{BAR_COLORS.map((option) => (
						<ColorSwatchPicker.Item aria-label={option.name} color={option.color} key={option.name}>
							<ColorSwatchPicker.Swatch />
						</ColorSwatchPicker.Item>
					))}
				</ColorSwatchPicker>
			</div>
		</Card>
	);
}

export function ImportDemo() {
	return (
		<Card className={DEMO_CARD_CLASS_NAME}>
			<dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6 gap-y-4 [&>dt]:font-bold">
				<dt>MEE6</dt>
				<dd>
					<Chip className="bg-accent text-accent-foreground" size="lg">
						Runs by itself
					</Chip>
				</dd>
				<dt>Polaris</dt>
				<dd>
					<ExternalLink
						className={linkVariants().base({ className: "gap-2 font-bold underline underline-offset-4" })}
						href={SUPPORT_SERVER_INVITE}
					>
						<Discord aria-hidden className="size-4.5 shrink-0" />
						By hand, in the support server
					</ExternalLink>
				</dd>
				<dt>Amari</dt>
				<dd className="text-muted">Not available right now</dd>
			</dl>
		</Card>
	);
}

function ChatLine({ author, content, earned }: Omit<ChatMessage, "id">) {
	const isBot = author === "Lurkr";

	return (
		<li className="flex gap-3 leading-snug">
			<Avatar aria-hidden className="size-10 shrink-0">
				<Avatar.Fallback className="bg-default text-base font-extrabold text-default-foreground">
					{isBot ? <LurkrMark className="w-8 [--mark-edge:transparent]" /> : author[0]!.toUpperCase()}
				</Avatar.Fallback>
			</Avatar>

			<div className="min-w-0 flex-1">
				<span className="font-extrabold">{author}</span>
				{isBot ? (
					<Chip className="ml-2 gap-0.5 bg-[#4752c4] font-bold text-white" size="sm">
						<Check aria-label="Verified" className="size-3.5" />
						APP
					</Chip>
				) : null}
				{earned ? (
					<Chip className="ml-2 bg-brand-yellow text-navy tabular-nums" size="sm">
						+{earned} XP
					</Chip>
				) : null}
				<p className="mt-0.5 break-words">{content}</p>
			</div>
		</li>
	);
}

function Mention({ children }: { readonly children: ReactNode }) {
	return (
		<span className="rounded-sm bg-blurple/15 px-0.5 font-semibold text-[#3a45c4] dark:text-[#b9c0ff]">{children}</span>
	);
}
