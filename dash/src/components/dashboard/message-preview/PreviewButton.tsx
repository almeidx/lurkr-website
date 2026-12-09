import { Button, Modal, Spinner } from "@heroui/react";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, Suspense, useId, useRef, useState } from "react";
import Eye from "~icons/gravity-ui/eye";

// The preview is `children`, rendered only while the dialog is open. As the button is reached, `preload` loads its code
// and asks for what it opens with.
export function PreviewButton({ children, preload }: PreviewButtonProps) {
	const queryClient = useQueryClient();
	const [isOpen, setIsOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const descriptionId = useId();

	function handlePreload() {
		void preload(queryClient);
	}

	function handleOpen() {
		// Safari does not focus a clicked button, and the modal returns focus to the focused element when it closes.
		triggerRef.current?.focus();
		setIsOpen(true);
	}

	return (
		<>
			<Button
				className="shrink-0"
				onFocus={handlePreload}
				onHoverStart={handlePreload}
				onPress={handleOpen}
				onPressStart={handlePreload}
				ref={triggerRef}
				size="sm"
				variant="tertiary"
			>
				<Eye />
				Preview
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
				{/* On a phone the dialog is a sheet as tall and wide as the screen. On a wider one it hangs from the top, so
				    that nothing in it moves as a message of another height arrives. */}
				<Modal.Container className="max-sm:p-0">
					<Modal.Dialog
						aria-describedby={descriptionId}
						className="max-sm:h-full max-sm:rounded-none sm:mt-0 sm:max-w-2xl"
					>
						<Modal.CloseTrigger />

						<Modal.Header>
							<Modal.Heading>Preview</Modal.Heading>
							<p className="text-sm text-muted" id={descriptionId}>
								What Lurkr posts, with example values.
							</p>
						</Modal.Header>

						<Modal.Body className="pt-4">
							<Suspense fallback={<PreviewSpinner />}>{children}</Suspense>
						</Modal.Body>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

// Shown while the preview's code loads, and then while its message does
export function PreviewSpinner() {
	return <Spinner aria-label="Loading the preview" className="mx-auto my-8 block" />;
}

interface PreviewButtonProps {
	readonly children: ReactNode;
	preload(queryClient: QueryClient): unknown;
}
