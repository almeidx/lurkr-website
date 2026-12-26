import { Button, Disclosure, Dropdown, Label, RouterProvider, Separator } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import clsx from "clsx";
import ArrowRightFromSquare from "~icons/gravity-ui/arrow-right-from-square";
import ArrowUpRightFromSquare from "~icons/gravity-ui/arrow-up-right-from-square";
import Person from "~icons/gravity-ui/person";
import Server from "~icons/gravity-ui/server";
import { ImageWithFallback } from "@/components/image-with-fallback.tsx";
import { LINK_INACTIVE_CLASSES, MOBILE_LINK_CLASSES } from "@/components/layout/navbar.tsx";
import { SUPPORT_SERVER_INVITE } from "@/lib/shared-links.ts";
import type { User } from "@/modules/session/api-types.ts";
import { currentUserQueryOptions, logout } from "@/modules/session/api.ts";
import { userAvatar } from "@/utils/discord-cdn.ts";

const MENU_ICON_CLASSES = "size-4 shrink-0 text-muted";
const MOBILE_ITEM_CLASSES = clsx(MOBILE_LINK_CLASSES, LINK_INACTIVE_CLASSES, "w-full");

function useSignOut() {
	const queryClient = useQueryClient();
	const router = useRouter();

	return async () => {
		await logout();
		await router.navigate({ to: "/" });

		// An answer still on its way would sign the user back in
		const { queryKey } = currentUserQueryOptions();
		await queryClient.cancelQueries({ exact: true, queryKey });
		queryClient.setQueryData(queryKey, null);

		// The other cached queries are the signed-out user's, but for the home page's, which is on screen and the same for
		// anyone
		queryClient.removeQueries({ predicate: (query) => query.getObserversCount() === 0 });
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
			<div className="hidden min-w-0 md:block">
				<RouterProvider navigate={(href) => void router.navigate({ href })}>
					<Dropdown>
						<Button className="max-w-full" variant="tertiary">
							<ImageWithFallback
								alt="Your profile picture"
								className="aspect-square shrink-0 rounded-full"
								height={24}
								loading="eager"
								src={userAvatar(id, avatar, { size: 32 })}
								width={24}
							/>

							<span className="max-w-56 truncate text-sm">{globalName ?? username}</span>
						</Button>

						<Dropdown.Popover className="min-w-48" placement="bottom end">
							<Dropdown.Menu>
								<Dropdown.Item {...menuLink("/profile")} id="profile" textValue="Your profile">
									<Person aria-hidden className={MENU_ICON_CLASSES} />
									<Label>Your profile</Label>
								</Dropdown.Item>

								<Dropdown.Item {...menuLink("/guilds")} id="servers" textValue="Your servers">
									<Server aria-hidden className={MENU_ICON_CLASSES} />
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
									<ArrowUpRightFromSquare aria-hidden className={MENU_ICON_CLASSES} />
									<Label>Support server</Label>
								</Dropdown.Item>

								<Dropdown.Item id="logout" onAction={() => void signOut()} textValue="Logout">
									<ArrowRightFromSquare aria-hidden className={MENU_ICON_CLASSES} />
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
	const signOut = useSignOut();

	return (
		<Disclosure className="md:hidden">
			{/* The menu is at the bottom of the drawer: the list opens above the name that toggles it */}
			<Disclosure.Content>
				<ul className="flex flex-col gap-0.5 pb-1">
					<li>
						<Link className={MOBILE_ITEM_CLASSES} to="/profile">
							<Person aria-hidden className="size-5 shrink-0" />
							Your profile
						</Link>
					</li>

					<li>
						<Link className={MOBILE_ITEM_CLASSES} to="/guilds">
							<Server aria-hidden className="size-5 shrink-0" />
							Your servers
						</Link>
					</li>

					<li>
						<a className={MOBILE_ITEM_CLASSES} href={SUPPORT_SERVER_INVITE} rel="noopener noreferrer" target="_blank">
							<ArrowUpRightFromSquare aria-hidden className="size-5 shrink-0" />
							Support server
						</a>
					</li>

					<li>
						<button className={MOBILE_ITEM_CLASSES} onClick={() => void signOut()} type="button">
							<ArrowRightFromSquare aria-hidden className="size-5 shrink-0" />
							Logout
						</button>
					</li>
				</ul>
			</Disclosure.Content>

			<Disclosure.Heading>
				<Disclosure.Trigger className={MOBILE_ITEM_CLASSES}>
					<ImageWithFallback
						alt="Your profile picture"
						className="aspect-square size-5 rounded-full"
						height={20}
						src={userAvatar(id, avatar, { size: 32 })}
						width={20}
					/>

					<span className="flex-1 truncate text-left">{globalName ?? username}</span>

					<Disclosure.Indicator className="size-5 rotate-180 data-[expanded=true]:rotate-0" />
				</Disclosure.Trigger>
			</Disclosure.Heading>
		</Disclosure>
	);
}
