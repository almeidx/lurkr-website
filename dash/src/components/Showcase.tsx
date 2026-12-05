import { Surface } from "@heroui/react";
import clsx from "clsx";
import type { PropsWithChildren } from "react";

export function Showcase({
	children,
	title,
	imgSrc,
	description,
	index,
}: PropsWithChildren<{ title: string; imgSrc: string; description: string; index: number }>) {
	return (
		<div className={clsx("flex flex-col gap-2 xl:gap-8", index % 2 === 0 ? "xl:flex-row" : "xl:flex-row-reverse")}>
			<img
				alt={title}
				className="aspect-2/1"
				decoding="async"
				height={300}
				loading={index < 2 ? "eager" : "lazy"}
				src={imgSrc}
				width={600}
			/>

			<div className="flex flex-col gap-2 xl:grid xl:grid-rows-3">
				<div className="hidden xl:block" />

				<div className="row-span-2 flex flex-col gap-4 text-center xl:grid xl:grid-cols-4">
					<div className="hidden xl:flex xl:justify-end">
						<Surface className="size-fit rounded-xl p-3">{children}</Surface>
					</div>

					<div className="col-span-3 flex flex-col xl:gap-4">
						<p className="mt-3 text-xl font-bold text-shadow-regular xl:place-self-start xl:text-3xl">{title}</p>
						<p className="max-w-md tracking-tighter text-muted xl:text-left xl:text-xl">{description}</p>
					</div>
				</div>
			</div>
		</div>
	);
}
