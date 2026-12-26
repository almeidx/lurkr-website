import { Button, Dropdown, Label } from "@heroui/react";
import { useEffect, useEffectEvent, useRef } from "react";
import Ellipsis from "~icons/gravity-ui/ellipsis";
import { API_KEY_ACTIONS, type ApiKeyAction } from "@/modules/profile/api-key-actions.ts";

export function ApiKeyRowActions({ onAction, onMenuClosed, onMenuOpened }: ApiKeyRowActionsProps) {
	const buttonRef = useRef<HTMLButtonElement>(null);

	function handleClosed() {
		// React Aria only returns focus a frame later, and a dialog that opens before then has nothing to return it to
		if (document.activeElement === document.body) buttonRef.current?.focus();
		onMenuClosed();
	}

	return (
		<Dropdown onOpenChange={(open) => open && onMenuOpened()}>
			<Button aria-label="Actions" className="-mr-2 size-8 min-w-0 p-0" ref={buttonRef} variant="ghost">
				<Ellipsis className="size-4" />
			</Button>
			<Dropdown.Popover placement="bottom end">
				<Dropdown.Menu onAction={(key) => onAction(key as ApiKeyAction)}>
					{API_KEY_ACTIONS.map((action) => (
						<Dropdown.Item
							id={action.id}
							key={action.id}
							textValue={action.label}
							variant={"variant" in action ? action.variant : undefined}
						>
							<Label>{action.label}</Label>
						</Dropdown.Item>
					))}
				</Dropdown.Menu>
				<OnUnmount onUnmount={handleClosed} />
			</Dropdown.Popover>
		</Dropdown>
	);
}

/** Tells when the popover it is in is really gone: `onOpenChange` is called before the exit animation. */
function OnUnmount({ onUnmount }: { onUnmount(): void }) {
	const handleUnmount = useEffectEvent(onUnmount);

	useEffect(() => () => handleUnmount(), []);

	return null;
}

interface ApiKeyRowActionsProps {
	onAction(action: ApiKeyAction): void;
	/** The menu has left the page, after its exit animation. */
	onMenuClosed(): void;
	onMenuOpened(): void;
}
