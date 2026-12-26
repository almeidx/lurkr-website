import { Button, type ButtonProps, Modal, Spinner } from "@heroui/react";
import { type ComponentProps, type PropsWithChildren, type ReactNode, useId, useRef, useState } from "react";

export function Confirmation({
	children,
	buttonText,
	onConfirm,
	disabled = false,
	isPending = false,
	restoreFocus,
	size,
	useSubmitButton,
	variant,
}: ConfirmationProps) {
	const [isOpen, setIsOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const descriptionId = useId();

	function handleOpen() {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		triggerRef.current?.focus();
		setIsOpen(true);
	}

	function handleConfirm() {
		// The dialog still takes presses while it fades out: closing it, confirmed or not, is final until it opens again.
		if (!isOpen) {
			return;
		}

		setIsOpen(false);

		// The action can become unavailable under the open dialog. Disabling Confirm would drop the focus out of it.
		if (disabled || isPending) {
			return;
		}

		if (useSubmitButton) {
			// The modal is rendered outside of the surrounding form, so it has to be submitted through the trigger.
			triggerRef.current?.form?.requestSubmit();
		} else {
			void onConfirm();
		}
	}

	return (
		<>
			<Button
				isDisabled={disabled}
				isPending={isPending}
				onPress={handleOpen}
				ref={triggerRef}
				size={size}
				variant={variant}
			>
				{isPending && <Spinner color="current" size="sm" />}
				{buttonText}
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} restoreFocus={restoreFocus} variant="blur">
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

export type ConfirmationProps = ConfirmationAction &
	PropsWithChildren<{
		readonly buttonText: ReactNode;
		readonly disabled?: boolean;
		/** Whether the confirmed action is running. Unlike a disabled button, a pending one can take the focus back. */
		readonly isPending?: boolean;
		/** What takes the focus when the dialog closes, for a button that can be disabled by then. The button if not set. */
		readonly restoreFocus?: ComponentProps<typeof Modal.Backdrop>["restoreFocus"];
		readonly size?: ButtonProps["size"];
		readonly variant: ButtonProps["variant"];
	}>;

/** What confirming does: call `onConfirm`, or submit the form around the button. */
export type ConfirmationAction =
	| { onConfirm(): void | Promise<void>; readonly useSubmitButton?: never }
	| { readonly onConfirm?: never; readonly useSubmitButton: true };
