import { Alert, Button, Modal } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { CatchBoundary } from "@tanstack/react-router";
import { type FunctionComponent, type ReactNode, Suspense, use, useRef, useState } from "react";
import Eye from "~icons/gravity-ui/eye";
import type { Guild } from "@/modules/dashboard/api-types.ts";
import { prefetchTemplateRender } from "@/modules/dashboard/messages/preview/api.ts";
import type { TemplatePreview } from "@/modules/dashboard/messages/preview/message-preview.tsx";
import { PreviewSpinner } from "@/modules/dashboard/messages/preview/preview-spinner.tsx";
import type { PreviewTemplate } from "@/modules/dashboard/messages/preview/preview-template.ts";

// Only downloaded for someone who reaches the button: the preview brings Discord's markdown renderer with it
async function loadPreview() {
	const preview = await import("@/modules/dashboard/messages/preview/message-preview.tsx");
	return preview.TemplatePreview;
}

// As the button is reached, the preview's code is loaded and what it opens with is asked for. It shows what `template`
// makes of the `form`'s values, saved or not, only while the dialog is open. Whatever fails in it stays in the dialog:
// the page behind holds unsaved edits.
export function PreviewButton<Values>({ form, guild, template }: PreviewProps<Values>) {
	const queryClient = useQueryClient();
	const [isOpen, setIsOpen] = useState(false);
	const [loading, setLoading] = useState<Promise<typeof TemplatePreview>>();
	const triggerRef = useRef<HTMLButtonElement>(null);

	function prefetch() {
		const { values } = form.state;

		// The API would refuse templates the form has issues with
		if (!template.issues?.(values).length) {
			prefetchTemplateRender(queryClient, guild.id, template.request(values, template.defaultSample(values)));
		}
	}

	function start(promise: Promise<typeof TemplatePreview>) {
		setLoading(promise);
		// Code that does not load is the dialog's to show
		promise.then(prefetch, () => {});
	}

	// Code that did not load is asked for again by "Try again" only
	function handlePreload() {
		start(loading ?? loadPreview());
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
					<Modal.Dialog className="max-sm:h-full max-sm:rounded-none sm:mt-0 sm:max-w-2xl">
						<Modal.CloseTrigger />

						<Modal.Header>
							<Modal.Heading>Preview</Modal.Heading>
						</Modal.Header>

						<Modal.Body className="pt-4">
							<CatchBoundary
								// oxlint-disable-next-line react/no-unstable-nested-components -- it holds nothing that being made anew could lose
								errorComponent={({ reset }) => (
									<PreviewFailed
										onRetry={() => {
											start(loadPreview());
											reset();
										}}
									/>
								)}
								getResetKey={() => "preview"}
								onCatch={(error) => console.error("Failed to show the preview", error)}
							>
								<Suspense fallback={<PreviewSpinner />}>
									{loading ? <Loaded form={form} guild={guild} loading={loading} template={template} /> : null}
								</Suspense>
							</CatchBoundary>
						</Modal.Body>
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}

function Loaded<Values>({ form, guild, loading, template }: LoadedProps<Values>) {
	const Preview = use(loading);

	return (
		<form.Subscribe selector={(state) => state.values}>
			{(values) => <Preview guild={guild} template={template} values={values} />}
		</form.Subscribe>
	);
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

interface PreviewProps<Values> {
	/** The form the templates are edited in: what `useSettingsForm` returned as `form`. */
	readonly form: {
		readonly state: { readonly values: Values };
		readonly Subscribe: FunctionComponent<{
			children(values: Values): ReactNode;
			selector(state: { readonly values: Values }): Values;
		}>;
	};
	readonly guild: Guild;
	readonly template: PreviewTemplate<Values>;
}

interface LoadedProps<Values> extends PreviewProps<Values> {
	readonly loading: Promise<typeof TemplatePreview>;
}
