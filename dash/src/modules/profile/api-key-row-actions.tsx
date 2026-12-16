import { Button, Dropdown, Label } from "@heroui/react";
import Ellipsis from "~icons/gravity-ui/ellipsis";
import { API_KEY_ACTIONS, type ApiKeyAction } from "@/modules/profile/api-key-actions.ts";

export function ApiKeyRowActions({ onAction }: { onAction(action: ApiKeyAction): void }) {
	function handleAction(key: string | number) {
		// Delay opening the dialog so the dropdown popover's CSS exit transition
		// completes first — otherwise both overlays coexist in the DOM.
		setTimeout(() => onAction(key as ApiKeyAction), 150);
	}

	return (
		<Dropdown>
			<Button aria-label="Actions" className="-mr-2 size-8 min-w-0 p-0" variant="ghost">
				<Ellipsis className="size-4" />
			</Button>
			<Dropdown.Popover placement="bottom end">
				<Dropdown.Menu onAction={handleAction}>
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
			</Dropdown.Popover>
		</Dropdown>
	);
}
