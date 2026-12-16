import { Button, Modal, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteUserBackground, userBackgroundQueryOptions } from "@/modules/profile/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function DeleteBackgroundDialog({ onClose }: { onClose(): void }) {
	const queryClient = useQueryClient();
	const deletion = useMutation({
		// The cache is brought in line here, so a delete that finishes after the dialog was closed still shows
		mutationFn: async () => {
			await deleteUserBackground();
			queryClient.setQueryData(userBackgroundQueryOptions().queryKey, { status: "none" });
		},
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to delete background.")),
		onSuccess: onClose,
	});

	return (
		<Modal.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-100">
					<Modal.CloseTrigger />
					<Modal.Header>
						<Modal.Heading>Delete Background</Modal.Heading>
					</Modal.Header>
					<Modal.Body>
						<p>Are you sure you want to delete your background image? This cannot be undone.</p>
					</Modal.Body>
					<Modal.Footer>
						<Button onPress={onClose} variant="secondary">
							Cancel
						</Button>
						<Button isDisabled={deletion.isPending} onPress={() => deletion.mutate()} variant="danger">
							{deletion.isPending ? "Deleting..." : "Delete"}
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}
