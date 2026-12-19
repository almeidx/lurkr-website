import discoverableSvg from "@/assets/guild-badges/discoverable.svg";
import partnerSvg from "@/assets/guild-badges/partner.svg";
import verifiedSvg from "@/assets/guild-badges/verified.svg";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import type { FeaturedGuild } from "@/modules/home/api-types.ts";
import { formatToNearestOrderOfMagnitude } from "@/modules/home/format-to-nearest-order-of-magnitude.ts";
import { guildIcon } from "@/utils/discord-cdn.ts";
import { formatNumber } from "@/utils/format-number.ts";

/** The servers Lurkr is in that people may know, with their sizes. */
export function FeaturedGuilds({ guilds }: { readonly guilds: readonly FeaturedGuild[] }) {
	return (
		<ul className="flex flex-wrap gap-2.5">
			{guilds.map((guild) => (
				<FeaturedGuildTag key={guild.id} {...guild} />
			))}
		</ul>
	);
}

function FeaturedGuildTag({ icon, id, memberCount, name, partner, verified }: FeaturedGuild) {
	const badge = verified
		? { label: "Verified server", src: verifiedSvg }
		: partner
			? { label: "Partnered server", src: partnerSvg }
			: { label: "Discoverable server", src: discoverableSvg };

	return (
		<li className="flex max-w-full items-center gap-2.5 rounded-2xl bg-paper py-1.5 pr-4 pl-1.5 text-navy">
			<ImageWithFallback
				alt=""
				className="size-9 rounded-full no-drag"
				height={36}
				loading="lazy"
				src={guildIcon(id, icon, { format: "webp", size: 64 })}
				width={36}
			/>
			<img alt={badge.label} className="size-4.5 shrink-0 no-drag" height={18} src={badge.src} width={18} />
			<span className="truncate font-bold">{name}</span>
			<span className="shrink-0 text-[#31536a]">
				{formatNumber(formatToNearestOrderOfMagnitude(memberCount))}
				<span className="sr-only"> members</span>
			</span>
		</li>
	);
}
