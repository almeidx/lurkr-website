import { Button, Modal } from "@heroui/react";

export function DeleteBackgroundDialog({ isDeleting, onClose, onConfirm }: DeleteBackgroundDialogProps) {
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
						<Button isDisabled={isDeleting} onPress={onConfirm} variant="danger">
							{isDeleting ? "Deleting..." : "Delete"}
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}

interface DeleteBackgroundDialogProps {
	/** The delete belongs to the section, not the dialog: one that is closed and opened again is still deleting. */
	readonly isDeleting: boolean;
	onClose(): void;
	onConfirm(): void;
}
