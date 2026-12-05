import { Button, Spinner } from "@heroui/react";

export function SaveButton({ pending, success }: SaveButtonProps) {
	return (
		<Button className="w-40" isPending={pending} type="submit" variant={success === false ? "danger" : "primary"}>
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
