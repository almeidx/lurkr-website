import { Alert, Button, Modal, Spinner } from "@heroui/react";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { CatchBoundary } from "@tanstack/react-router";
import { type ReactNode, Suspense, use, useId, useRef, useState } from "react";
import Eye from "~icons/gravity-ui/eye";

// As the button is reached, `load` loads the preview's code and `prefetch` asks for what it opens with. `children`
// render it, only while the dialog is open. Whatever fails in it stays in the dialog: the page behind holds unsaved
// edits.
export function PreviewButton<Preview>({ children, load, prefetch }: PreviewButtonProps<Preview>) {
	const queryClient = useQueryClient();
	const [isOpen, setIsOpen] = useState(false);
	const [loading, setLoading] = useState<Promise<Preview>>();
	const triggerRef = useRef<HTMLButtonElement>(null);
	const descriptionId = useId();

	function start(promise: Promise<Preview>) {
		setLoading(promise);
		// Code that does not load is the dialog's to show
		promise.then(
			(preview) => prefetch(preview, queryClient),
			() => {},
		);
	}

	// Code that did not load is asked for again by "Try again" only
	function handlePreload() {
		start(loading ?? load());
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
							<CatchBoundary
								// oxlint-disable-next-line react/no-unstable-nested-components -- it holds nothing that being made anew could lose
								errorComponent={({ reset }) => (
									<PreviewFailed
										onRetry={() => {
											start(load());
											reset();
										}}
									/>
								)}
								getResetKey={() => "preview"}
								onCatch={(error) => console.error("Failed to show the preview", error)}
							>
								<Suspense fallback={<PreviewSpinner />}>
									{loading ? <Loaded loading={loading}>{children}</Loaded> : null}
								</Suspense>
							</CatchBoundary>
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

function Loaded<Preview>({ children, loading }: LoadedProps<Preview>): ReactNode {
	return children(use(loading));
}

function PreviewFailed({ onRetry }: { onRetry(): void }) {
	return (
		<Alert role="alert" status="danger">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>The preview could not be loaded</Alert.Title>
				<Alert.Description>Your edits are still on the page. Check your connection, then try again.</Alert.Description>
				<Button className="mt-2" onPress={onRetry} size="sm" variant="danger">
					Try again
				</Button>
			</Alert.Content>
		</Alert>
	);
}

interface LoadedProps<Preview> {
	children(preview: Preview): ReactNode;
	readonly loading: Promise<Preview>;
}

interface PreviewButtonProps<Preview> extends Pick<LoadedProps<Preview>, "children"> {
	load(): Promise<Preview>;
	prefetch(preview: Preview, queryClient: QueryClient): void;
}
