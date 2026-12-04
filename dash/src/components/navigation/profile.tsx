import { Button, Dropdown, Label, RouterProvider, Separator } from "@heroui/react";
import { Link, useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import ArrowRightFromSquare from "~icons/gravity-ui/arrow-right-from-square";
import ArrowUpRightFromSquare from "~icons/gravity-ui/arrow-up-right-from-square";
import ChevronDown from "~icons/gravity-ui/chevron-down";
import Person from "~icons/gravity-ui/person";
import Server from "~icons/gravity-ui/server";
import fallbackAvatarImg from "@/assets/fallback-avatar.webp";
import { ImageWithFallback } from "@/components/ImageWithFallback.tsx";
import { logout, type User } from "@/lib/auth.ts";
import { SUPPORT_SERVER_INVITE } from "@/shared-links.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";

function useSignOut() {
	const router = useRouter();

	return async () => {
		await logout();
		await router.navigate({ to: "/" });
		await router.invalidate();
	};
}

export function ProfileButton({ avatar, globalName, id, username }: User) {
	const router = useRouter();
	const signOut = useSignOut();

	function menuLink(to: "/guilds" | "/profile") {
		return { href: router.buildLocation({ to }).href, onHoverStart: () => void router.preloadRoute({ to }) };
	}

	return (
		<>
			<div className="hidden md:block">
				<RouterProvider navigate={(href) => void router.navigate({ href })}>
					<Dropdown>
						<Button className="bg-white/10 hover:bg-white/15" variant="ghost">
							<ImageWithFallback
								alt="Your profile picture"
								className="aspect-square rounded-full"
								fallback={fallbackAvatarImg}
								height={24}
								loading="eager"
								src={userAvatar(id, avatar, { size: 32 })}
								width={24}
							/>

							<span className="max-w-32 truncate text-sm xl:max-w-56">{globalName ?? username}</span>
						</Button>

						<Dropdown.Popover className="min-w-48">
							<Dropdown.Menu>
								<Dropdown.Item {...menuLink("/profile")} id="profile" textValue="Your profile">
									<Label>Your profile</Label>
								</Dropdown.Item>

								<Dropdown.Item {...menuLink("/guilds")} id="servers" textValue="Your servers">
									<Label>Your servers</Label>
								</Dropdown.Item>

								<Separator />

								<Dropdown.Item
									href={SUPPORT_SERVER_INVITE}
									id="support"
									rel="noopener noreferrer"
									target="_blank"
									textValue="Support server"
								>
									<Label>Support server</Label>
								</Dropdown.Item>

								<Dropdown.Item id="logout" onAction={() => void signOut()} textValue="Logout">
									<Label>Logout</Label>
								</Dropdown.Item>
							</Dropdown.Menu>
						</Dropdown.Popover>
					</Dropdown>
				</RouterProvider>
			</div>

			<MobileProfileMenu avatar={avatar} globalName={globalName} id={id} username={username} />
		</>
	);
}

function MobileProfileMenu({
	avatar,
	globalName,
	id,
	username,
}: Pick<User, "avatar" | "globalName" | "id" | "username">) {
	const [expanded, setExpanded] = useState(false);
	const signOut = useSignOut();

	return (
		<div className="md:hidden">
			<div
				className={clsx(
					"grid transition-[grid-template-rows] duration-200 ease-out",
					expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				)}
			>
				<ul className="mb-1 flex flex-col gap-0.5 overflow-hidden">
					<li>
						<Link
							className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
							tabIndex={expanded ? undefined : -1}
							to="/profile"
						>
							<Person aria-hidden className="size-5 shrink-0" />
							Your profile
						</Link>
					</li>

					<li>
						<Link
							className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
							tabIndex={expanded ? undefined : -1}
							to="/guilds"
						>
							<Server aria-hidden className="size-5 shrink-0" />
							Your servers
						</Link>
					</li>

					<li>
						<a
							className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
							href={SUPPORT_SERVER_INVITE}
							rel="noopener noreferrer"
							tabIndex={expanded ? undefined : -1}
							target="_blank"
						>
							<ArrowUpRightFromSquare aria-hidden className="size-5 shrink-0" />
							Support server
						</a>
					</li>

					<li>
						<button
							className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
							onClick={() => void signOut()}
							tabIndex={expanded ? undefined : -1}
							type="button"
						>
							<ArrowRightFromSquare aria-hidden className="size-5 shrink-0" />
							Logout
						</button>
					</li>
				</ul>
			</div>

			<button
				className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
				onClick={() => setExpanded(!expanded)}
				type="button"
			>
				<ImageWithFallback
					alt="Your profile picture"
					className="aspect-square size-5 rounded-full"
					fallback={fallbackAvatarImg}
					height={20}
					src={userAvatar(id, avatar, { size: 32 })}
					width={20}
				/>

				<span className="flex-1 truncate text-left">{globalName ?? username}</span>

				<ChevronDown
					aria-hidden
					className={clsx("size-5 shrink-0 transition-transform", expanded ? "rotate-0" : "rotate-180")}
				/>
			</button>
		</div>
	);
}
