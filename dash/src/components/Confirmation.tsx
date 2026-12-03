import { Button, Modal } from "@heroui/react";
import { type MouseEvent, type PropsWithChildren, type ReactNode, useId, useRef, useState } from "react";

export function Confirmation({
	className,
	children,
	buttonText,
	onConfirm,
	disabled = false,
	useSubmitButton = false,
}: ConfirmationProps) {
	const [isOpen, setIsOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const descriptionId = useId();

	function handleOpen(event: MouseEvent<HTMLButtonElement>) {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		event.currentTarget.focus();
		setIsOpen(true);
	}

	function handleConfirm() {
		setIsOpen(false);

		void onConfirm?.();

		// The modal is rendered outside of the surrounding form, so it has to be submitted through the trigger.
		if (useSubmitButton) {
			triggerRef.current?.form?.requestSubmit();
		}
	}

	return (
		<>
			<button className={className} disabled={disabled} onClick={handleOpen} ref={triggerRef} type="button">
				{buttonText}
			</button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
				<Modal.Container placement="top">
					<Modal.Dialog aria-describedby={descriptionId}>
						<Modal.Header>
							<Modal.Heading className="flex items-center gap-2">{buttonText}</Modal.Heading>
						</Modal.Header>

						<Modal.Body id={descriptionId}>{children}</Modal.Body>

						<Modal.Footer>
							<Button slot="close" variant="secondary">
								Cancel
							</Button>

							<Button onPress={handleConfirm} variant="danger">
								Confirm
							</Button>
						</Modal.Footer>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

interface ConfirmationProps extends PropsWithChildren {
	readonly buttonText: ReactNode;
	readonly className: string;
	onConfirm?(): void | Promise<void>;
	disabled?: boolean;
	useSubmitButton?: boolean;
}
