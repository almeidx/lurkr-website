import { Alert, Avatar, CloseButton, Typography } from "@heroui/react";
import { useRouter } from "@tanstack/react-router";
import Rocket from "~icons/gravity-ui/rocket";
import { dismissWrappedNotice } from "@/modules/home/wrapped.ts";

export function WrappedNotice({ year }: { readonly year: number }) {
	const router = useRouter();

	function dismiss() {
		dismissWrappedNotice(year);
		// The loader of the home page decides whether there is a notice
		void router.invalidate({ filter: (match) => match.routeId === "/" });
	}

	return (
		<div className="mx-4 mt-6 max-w-3xl md:mx-0">
			<div className="rounded-2xl bg-gradient-lurkr p-px">
				<Alert className="rounded-[calc(var(--radius-2xl)-1px)]">
					<Alert.Indicator>
						<Avatar>
							<Avatar.Fallback>
								<Rocket className="size-6" />
							</Avatar.Fallback>
						</Avatar>
					</Alert.Indicator>
					<Alert.Content>
						<Alert.Title className="bg-gradient-lurkr bg-clip-text text-lg font-bold text-transparent">
							Lurkr Wrapped {year} is here!
						</Alert.Title>
						<Alert.Description>
							Run <Typography type="code">/wrapped</Typography> in your server to check out your year in review!
						</Alert.Description>
					</Alert.Content>
					<CloseButton onPress={dismiss} />
				</Alert>
			</div>
		</div>
	);
}
