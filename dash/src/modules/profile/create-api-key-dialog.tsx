import { Button, Input, Label, ListBox, Modal, Select, TextField, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { type InferOutput, nonEmpty, object, parse, picklist, pipe, string, transform, trim } from "valibot";
import Copy from "~icons/gravity-ui/copy";
import { fieldAria, FieldError } from "@/components/form/field-error.tsx";
import { api } from "@/lib/api.ts";
import { formValidationLogic, scrollToFirstError, useAppForm } from "@/lib/form.ts";
import { ApiKeyPermission } from "@/modules/dashboard/api-types.ts";
import { userApiKeysQueryOptions } from "@/modules/profile/api.ts";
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
	transform(({ expiration, name, permission }) => {
		const days = EXPIRATION_OPTIONS.find((option) => option.id === expiration)?.days;
		return { expiresAt: days ? new Date(Date.now() + days * Time.Days).toISOString() : undefined, name, permission };
	}),
);

export function CreateApiKeyDialog() {
	const queryClient = useQueryClient();
	const [isOpen, setIsOpen] = useState(false);

	const create = useMutation({
		mutationFn: async (json: InferOutput<typeof createApiKeySchema>) =>
			api.post("users/@me/keys", { json }).json<CreateApiKeyResult>(),
		onError: (error) => {
			console.error("Failed to create API key", error);
			toast.danger(extractErrorMessage(error, "Failed to create API key."));
		},
	});
	const apiKey = create.data?.key ?? null;

	const form = useAppForm({
		defaultValues: DEFAULT_VALUES,
		onSubmit: ({ value }) => {
			if (!create.isPending) create.mutate(parse(createApiKeySchema, value));
		},
		onSubmitInvalid: scrollToFirstError,
		validationLogic: formValidationLogic,
		validators: { onDynamic: createApiKeySchema },
	});

	function handleCloseDialog(open: boolean) {
		setIsOpen(open);
		if (!open) {
			// Not before: a fifth key would hide the button, and this dialog with it, while it shows the new key
			if (create.isSuccess) void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
			create.reset();
			form.reset();
		}
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		event.stopPropagation();
		void form.handleSubmit();
	}

	async function handleCopyApiKey(key: string) {
		await navigator.clipboard.writeText(key);
		toast.success("Copied to clipboard");
	}

	return (
		<>
			<Button onPress={() => setIsOpen(true)} size="sm" variant="primary">
				Create API Key
			</Button>

			<Modal.Backdrop isOpen={isOpen} onOpenChange={handleCloseDialog}>
				<Modal.Container placement="center">
					<Modal.Dialog className="sm:max-w-md">
						<Modal.CloseTrigger />
						<Modal.Header>
							<Modal.Heading>Create API Key</Modal.Heading>
							<p className="text-sm text-muted">
								{apiKey
									? "Copy your API Key and save it securely. It will not be shown again."
									: "Create a key to access Lurkr's API."}
							</p>
						</Modal.Header>

						{apiKey ? (
							<>
								<Modal.Body className="pt-4">
									<div className="space-y-3">
										<div className="flex items-center gap-2">
											<Input
												aria-label="API Key"
												className="flex-1 font-mono"
												readOnly
												value={apiKey}
												variant="secondary"
											/>
											<Button
												aria-label="Copy API Key to clipboard"
												onPress={() => void handleCopyApiKey(apiKey)}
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
									<Button onPress={() => handleCloseDialog(false)} variant="secondary">
										Close
									</Button>
								</Modal.Footer>
							</>
						) : (
							// `noValidate`: the schema is the only validator, and reports its errors under the fields
							<form noValidate onSubmit={handleSubmit}>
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
															<ListBox.Item id={ApiKeyPermission.Read} textValue="Read">
																Read
																<ListBox.ItemIndicator />
															</ListBox.Item>
															<ListBox.Item id={ApiKeyPermission.Write} textValue="Read/Write">
																Read/Write
																<ListBox.ItemIndicator />
															</ListBox.Item>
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
									<Button onPress={() => handleCloseDialog(false)} variant="secondary">
										Cancel
									</Button>
									<Button isDisabled={create.isPending} type="submit" variant="primary">
										{create.isPending ? "Creating..." : "Create"}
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

interface CreateApiKeyResult {
	id: string;
	key: string;
}
