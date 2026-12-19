import { Alert, CloseButton } from "@heroui/react";
import clsx from "clsx";
import type { ComponentType, ReactNode, SVGProps } from "react";

/** A banner that announces something, such as `/wrapped`, or that asks for attention. */
export function Announcement({ action, children, icon: Icon, onDismiss, title, tone = "news" }: AnnouncementProps) {
	return (
		<Alert className={clsx("announcement", `announcement--${tone}`)}>
			<div className="announcement__title">
				<Icon aria-hidden />
				<Alert.Title className="text-xl text-paper">{title}</Alert.Title>
			</div>

			<Alert.Content className="h-auto self-center px-5 py-3">
				<Alert.Description className="text-base text-navy">{children}</Alert.Description>
			</Alert.Content>

			<div className="flex flex-none items-center gap-3 pr-4 pb-4 pl-5 empty:hidden min-[700px]:py-3 min-[700px]:pl-0">
				{action}
				{onDismiss ? (
					<CloseButton
						aria-label={`Close: ${title}`}
						className="size-10 max-[700px]:absolute max-[700px]:top-1.5 max-[700px]:right-2"
						onPress={onDismiss}
					/>
				) : null}
			</div>
		</Alert>
	);
}

interface AnnouncementProps {
	/** A button or a link that does what the banner is about. */
	readonly action?: ReactNode;
	readonly children: ReactNode;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	/** Shows a close button. The caller remembers that the banner was dismissed. */
	onDismiss?(): void;
	readonly title: string;
	readonly tone?: "news" | "tip" | "warning";
}
