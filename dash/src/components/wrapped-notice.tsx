"use client";

import { Rocket } from "@gravity-ui/icons";
import { Alert, Avatar, CloseButton } from "@heroui/react";
import Cookies from "js-cookie";
import { useState } from "react";
import { WRAPPED_NOTICE_COOKIE } from "@/utils/wrapped.ts";

export function WrappedNotice({ year }: { readonly year: number }) {
	const [isVisible, setIsVisible] = useState(true);

	if (!isVisible) {
		return null;
	}

	function dismiss() {
		Cookies.set(WRAPPED_NOTICE_COOKIE, String(year), { expires: 90 });
		setIsVisible(false);
	}

	return (
		<div className="mx-4 mt-6 max-w-3xl md:mx-0">
			<div className="rounded-2xl bg-linear-to-r from-primary to-[#ffe87c] p-px">
				<Alert className="rounded-[15px]">
					<Alert.Indicator>
						<Avatar>
							<Rocket className="size-6" />
						</Avatar>
					</Alert.Indicator>
					<Alert.Content>
						<Alert.Title className="bg-linear-to-r from-primary to-[#ffe87c] bg-clip-text text-lg font-bold text-transparent">
							Lurkr Wrapped {year} is here!
						</Alert.Title>
						<Alert.Description className="text-white/90">
							Run <code className="rounded-md bg-white/10 px-2 py-0.5 font-mono font-medium">/wrapped</code> in your
							server to check out your year in review!
						</Alert.Description>
					</Alert.Content>
					<CloseButton onPress={dismiss} />
				</Alert>
			</div>
		</div>
	);
}
