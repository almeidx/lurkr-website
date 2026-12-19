import { Button, toast, Typography } from "@heroui/react";
import { useState } from "react";
import Copy from "~icons/gravity-ui/copy";
import Rocket from "~icons/gravity-ui/rocket";
import { Announcement } from "@/components/announcement.tsx";
import { dismissWrappedNotice } from "@/modules/home/wrapped.ts";

const COMMAND = "/wrapped";

export function WrappedNotice({ year }: { readonly year: number }) {
	const [isVisible, setIsVisible] = useState(true);

	if (!isVisible) {
		return null;
	}

	function dismiss() {
		dismissWrappedNotice(year);
		setIsVisible(false);
	}

	return (
		<div className="container mx-auto px-4 pt-4">
			<Announcement
				action={
					<Button className="bg-navy text-white hover:bg-navy/90" onPress={() => void copyCommand()}>
						<Copy aria-hidden />
						Copy {COMMAND}
					</Button>
				}
				icon={Rocket}
				onDismiss={dismiss}
				title={`Lurkr Wrapped ${year}`}
			>
				Your server’s year in review is ready. Run{" "}
				<Typography className="bg-navy/10 text-navy" type="code">
					{COMMAND}
				</Typography>{" "}
				in any channel to see it.
			</Announcement>
		</div>
	);
}

async function copyCommand() {
	try {
		await navigator.clipboard.writeText(COMMAND);
		toast.success(`Copied ${COMMAND}`, { description: "Paste it in your server." });
	} catch {
		toast(`Type ${COMMAND} in your server`);
	}
}
