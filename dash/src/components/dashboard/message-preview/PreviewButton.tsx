import { Button, Modal, Spinner } from "@heroui/react";
import { type ReactNode, Suspense, useId, useRef, useState } from "react";
import Eye from "~icons/gravity-ui/eye";

// The preview is `children`, rendered only while the dialog is open: `preload` loads its code as the button is reached
export function PreviewButton({ children, preload }: PreviewButtonProps) {
	const [isOpen, setIsOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const descriptionId = useId();

	function handleOpen() {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		triggerRef.current?.focus();
		setIsOpen(true);
	}

	return (
		<>
			<Button
				className="shrink-0"
				onFocus={preload}
				onHoverStart={preload}
				onPress={handleOpen}
				onPressStart={preload}
				ref={triggerRef}
				size="sm"
				variant="tertiary"
			>
				<Eye />
				Preview
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
				{/* On a phone the dialog is a sheet as tall and wide as the screen */}
				<Modal.Container className="max-sm:p-0">
					<Modal.Dialog aria-describedby={descriptionId} className="max-sm:h-full max-sm:rounded-none sm:max-w-2xl">
						<Modal.CloseTrigger />

						<Modal.Header>
							<Modal.Heading>Preview</Modal.Heading>
							<p className="text-sm text-muted" id={descriptionId}>
								What Lurkr posts, with example values.
							</p>
						</Modal.Header>

						<Modal.Body className="pt-4">
							<Suspense fallback={<Spinner aria-label="Loading the preview" className="mx-auto my-8 block" />}>
								{children}
							</Suspense>
						</Modal.Body>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

interface PreviewButtonProps {
	readonly children: ReactNode;
	preload(): unknown;
}
