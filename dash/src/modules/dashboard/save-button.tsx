import { Button, Spinner } from "@heroui/react";
import { useHydrated } from "@tanstack/react-router";

export function SaveButton({ pending, success }: SaveButtonProps) {
	// Before hydration the browser would submit the form itself, with the settings in the URL. As the form's default
	// button, a disabled one also keeps Enter in a field from submitting it.
	const hydrated = useHydrated();

	return (
		<Button
			className="w-40"
			isDisabled={!hydrated}
			isPending={pending}
			type="submit"
			variant={success === false ? "danger" : "primary"}
		>
			{pending ? (
				<>
					<Spinner color="current" size="sm" />
					Saving…
				</>
			) : success === null ? (
				"Save settings"
			) : success ? (
				"Saved!"
			) : (
				"Failed"
			)}
		</Button>
	);
}

interface SaveButtonProps {
	readonly pending: boolean;
	readonly success: boolean | null;
}
