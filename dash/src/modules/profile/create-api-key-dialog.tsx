import { Button, Input, Label, ListBox, Modal, Select, TextField, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useReducer } from "react";
import { flushSync } from "react-dom";
import { nonEmpty, object, parse, picklist, pipe, string, transform, trim } from "valibot";
import Copy from "~icons/gravity-ui/copy";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { formValidationLogic, scrollToFirstError, submitHandler, useAppForm } from "@/lib/form.ts";
import { API_KEY_PERMISSION_LABELS } from "@/modules/profile/api-key-permission.tsx";
import { ApiKeyPermission, type NewApiKey } from "@/modules/profile/api-types.ts";
import { createApiKey, userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { createApiKeyReducer, initialCreateApiKeyState } from "@/modules/profile/create-api-key-state.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import { Time } from "@/utils/time.ts";

const EXPIRATION_OPTIONS = [
	{ days: 7, id: "7d", label: "7 days" },
	{ days: 30, id: "30d", label: "30 days" },
	{ days: 90, id: "90d", label: "90 days" },
	{ days: 365, id: "1y", label: "1 year" },
	{ days: undefined, id: "never", label: "Never" },
] as const;

type Expiration = (typeof EXPIRATION_OPTIONS)[number]["id"];

interface CreateApiKeyValues {
	expiration: Expiration;
	name: string;
	permission: ApiKeyPermission;
}

const DEFAULT_VALUES: CreateApiKeyValues = { expiration: "never", name: "", permission: ApiKeyPermission.Read };

const createApiKeySchema = pipe(
	object({
		expiration: picklist(EXPIRATION_OPTIONS.map((option) => option.id)),
		name: pipe(string(), trim(), nonEmpty("Enter a name for the key.")),
		permission: picklist(Object.values(ApiKeyPermission)),
	}),
	transform(({ expiration, name, permission }): NewApiKey => {
		const days = EXPIRATION_OPTIONS.find((option) => option.id === expiration)?.days;
		return { expiresAt: days ? new Date(Date.now() + days * Time.Days).toISOString() : undefined, name, permission };
	}),
);

/** Stays mounted at the limit of keys, where only its button goes: the list refetching must not take the new key with it. */
export function CreateApiKeyDialog({ canCreate }: { readonly canCreate: boolean }) {
	const queryClient = useQueryClient();
	const [state, dispatch] = useReducer(createApiKeyReducer, initialCreateApiKeyState);
	const isCreating = state.status === "creating";

	const create = useMutation({
		// The key goes to the dialog alone and not into the mutation's result, which the cache keeps after the dialog closed
		mutationFn: async (newApiKey: NewApiKey) => {
			const { key } = await createApiKey(newApiKey);
			dispatch({ key, type: "created" });
		},
		// Offline it fails at once: waiting for the connection would hold the user in a dialog that does not close
		networkMode: "always",
		onError: (error) => {
			dispatch({ type: "failed" });
			console.error("Failed to create API key", error);
			toast.danger(extractErrorMessage(error, "Failed to create API key."));
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
		},
	});

	const form = useAppForm({
		defaultValues: DEFAULT_VALUES,
		onSubmit: ({ value }) => {
			if (state.status !== "form") return;
			// Rendered at once, for a second submit right behind this one to see it: it would create a key that is never shown
			flushSync(() => dispatch({ type: "submit" }));
			create.mutate(parse(createApiKeySchema, value));
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: createApiKeySchema },
	});

	function handleOpen() {
		form.reset();
		dispatch({ type: "open" });
	}

	function handleClose() {
		dispatch({ type: "close" });
	}

	async function handleCopyApiKey(key: string) {
		await navigator.clipboard.writeText(key);
		toast.success("Copied to clipboard");
	}

	return (
		<>
			{canCreate && (
				<Button onPress={handleOpen} size="sm" variant="primary">
					Create API Key
				</Button>
			)}

			{/* No way out while creating: a key created after the dialog closed could never be shown */}
			<Modal.Backdrop
				isDismissable={!isCreating}
				isKeyboardDismissDisabled={isCreating}
				isOpen={state.status !== "closed"}
				onOpenChange={(open) => !open && handleClose()}
			>
				<Modal.Container placement="center">
					<Modal.Dialog className="sm:max-w-md">
						{!isCreating && <Modal.CloseTrigger />}
						<Modal.Header>
							<Modal.Heading>Create API Key</Modal.Heading>
							<p className="text-sm text-muted">
								{state.status === "created"
									? "Copy your API Key and save it securely. It will not be shown again."
									: "Create a key to access Lurkr's API."}
							</p>
						</Modal.Header>

						{state.status === "created" ? (
							<>
								<Modal.Body className="pt-4">
									<div className="space-y-3">
										<div className="flex items-center gap-2">
											<Input
												aria-label="API Key"
												className="flex-1 font-mono"
												readOnly
												value={state.key}
												variant="secondary"
											/>
											<Button
												aria-label="Copy API Key to clipboard"
												onPress={() => void handleCopyApiKey(state.key)}
												variant="secondary"
											>
												<Copy className="size-4" />
											</Button>
										</div>

										<p className="text-sm text-muted">
											After securing your API Key, grant it access to guilds using the actions menu.
										</p>
									</div>
								</Modal.Body>
								<Modal.Footer>
									<Button onPress={handleClose} variant="secondary">
										Close
									</Button>
								</Modal.Footer>
							</>
						) : (
							// `noValidate`: the schema is the only validator, and reports its errors under the fields
							<form noValidate onSubmit={submitHandler(form)}>
								<Modal.Body className="overflow-visible pt-4">
									<div className="space-y-4">
										<form.Field name="name">
											{(field) => (
												<TextField
													isInvalid={!field.state.meta.isValid}
													name={field.name}
													onBlur={field.handleBlur}
													onChange={field.handleChange}
													value={field.state.value}
												>
													<Label>Name</Label>
													<Input {...fieldAria(field)} placeholder="Enter a name" />
													<FieldError field={field} />
												</TextField>
											)}
										</form.Field>

										<form.Field name="permission">
											{(field) => (
												<Select
													aria-describedby={fieldAria(field)["aria-describedby"]}
													className="w-full"
													isInvalid={!field.state.meta.isValid}
													onBlur={field.handleBlur}
													onChange={(key) => {
														if (key) field.handleChange(key as ApiKeyPermission);
													}}
													placeholder="Select permission"
													value={field.state.value}
												>
													<Label>Permission</Label>
													<Select.Trigger>
														<Select.Value />
														<Select.Indicator />
													</Select.Trigger>
													<Select.Popover>
														<ListBox>
															{Object.values(ApiKeyPermission).map((permission) => (
																<ListBox.Item
																	id={permission}
																	key={permission}
																	textValue={API_KEY_PERMISSION_LABELS[permission]}
																>
																	{API_KEY_PERMISSION_LABELS[permission]}
																	<ListBox.ItemIndicator />
																</ListBox.Item>
															))}
														</ListBox>
													</Select.Popover>
													<FieldError field={field} />
												</Select>
											)}
										</form.Field>

										<form.Field name="expiration">
											{(field) => (
												<Select
													aria-describedby={fieldAria(field)["aria-describedby"]}
													className="w-full"
													isInvalid={!field.state.meta.isValid}
													onBlur={field.handleBlur}
													onChange={(key) => {
														if (key) field.handleChange(key as Expiration);
													}}
													value={field.state.value}
												>
													<Label>Expiration</Label>
													<Select.Trigger>
														<Select.Value />
														<Select.Indicator />
													</Select.Trigger>
													<Select.Popover>
														<ListBox>
															{EXPIRATION_OPTIONS.map((option) => (
																<ListBox.Item id={option.id} key={option.id} textValue={option.label}>
																	{option.label}
																	<ListBox.ItemIndicator />
																</ListBox.Item>
															))}
														</ListBox>
													</Select.Popover>
													<FieldError field={field} />
												</Select>
											)}
										</form.Field>
									</div>
								</Modal.Body>
								<Modal.Footer>
									<Button isDisabled={isCreating} onPress={handleClose} variant="secondary">
										Cancel
									</Button>
									<Button isDisabled={isCreating} type="submit" variant="primary">
										{isCreating ? "Creating..." : "Create"}
									</Button>
								</Modal.Footer>
							</form>
						)}
					</Modal.Dialog>
				</Modal.Container>
			</Modal.Backdrop>
		</>
	);
}
