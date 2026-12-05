import { Card } from "@heroui/react";
import type { PropsWithChildren, ReactNode } from "react";

export function SidebarSection({ title, titleAction, children }: SidebarSectionProps) {
	return (
		<Card>
			<Card.Header className="flex-row items-center justify-between">
				<Card.Title>{title}</Card.Title>
				{titleAction}
			</Card.Header>

			<Card.Content>{children}</Card.Content>
		</Card>
	);
}

type SidebarSectionProps = PropsWithChildren<{ readonly title: string; readonly titleAction?: ReactNode }>;
