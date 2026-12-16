import { CloseButton } from "@heroui/react";
import { linkVariants } from "@heroui/styles";
import clsx from "clsx";
import { useEffect, useState } from "react";
import TriangleExclamation from "~icons/gravity-ui/triangle-exclamation";
import { ExternalLink } from "@/components/external-link.tsx";

export function PreviewWarning() {
	const [isClosed, setIsClosed] = useState(false);

	useEffect(() => {
		if (!isClosed) {
			document.body.style.paddingTop = "2.75rem";
		}
		return () => {
			document.body.style.paddingTop = "";
		};
	}, [isClosed]);

	if (isClosed) {
		return null;
	}

	const isBeta = import.meta.env.VITE_ENVIRONMENT === "beta";
	const isPtb = import.meta.env.VITE_ENVIRONMENT === "ptb";

	const versionName = isBeta ? "Beta Preview" : isPtb ? "Public Test Build" : "Unstable Preview";

	return (
		<div
			className={clsx(
				"fixed top-0 right-0 left-0 z-50 flex items-center justify-center gap-2 border-b border-separator px-4 py-2 text-center text-sm",
				{
					"bg-danger text-danger-foreground": !isBeta && !isPtb,
					"bg-default text-default-foreground": isBeta,
					"bg-warning text-warning-foreground": isPtb,
				},
			)}
		>
			<TriangleExclamation className="size-4 shrink-0" />
			<span>
				<span className="font-bold">{versionName}</span>, go to{" "}
				<ExternalLink className={linkVariants().base({ className: "text-current" })} href="https://lurkr.gg">
					lurkr.gg
				</ExternalLink>{" "}
				for the stable version
			</span>
			<CloseButton className="ml-auto shrink-0" onPress={() => setIsClosed(true)} />
		</div>
	);
}
