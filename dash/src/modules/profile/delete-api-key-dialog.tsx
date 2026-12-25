import { Button, Modal, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiKey } from "@/modules/profile/api-types.ts";
import { deleteApiKey, invalidateGuildsOfApiKey, userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function DeleteApiKeyDialog({ apiKey, onClose }: DeleteApiKeyDialogProps) {
	const queryClient = useQueryClient();
	const mutationKey = [...userApiKeysQueryOptions().queryKey, apiKey.id, "delete"];
	const deletion = useMutation({
		mutationFn: async () => deleteApiKey(apiKey.id),
		mutationKey,
		// Offline the request fails, instead of waiting for the connection in a dialog that can't be closed
		networkMode: "always",
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to delete API key.")),
		onSettled: () => {
			// Also after a failure: the key may be gone all the same, when the answer was lost or it was deleted elsewhere
			void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
			invalidateGuildsOfApiKey(
				queryClient,
				apiKey.guildAccess.map((access) => access.guildId),
			);
		},
	});

	function handleDelete() {
		// Asked of the cache: the second click of a double click can come before `isPending` has rendered
		if (queryClient.isMutating({ mutationKey })) return;

		// Passed here, `onSuccess` is skipped once this dialog is gone, which it is when the list loses the key first:
		// another key's dialog may be open by then
		deletion.mutate(undefined, { onSuccess: onClose });
	}

	return (
		// Not closed while deleting, so that the outcome is seen
		<Modal.Backdrop
			isDismissable={!deletion.isPending}
			isKeyboardDismissDisabled={deletion.isPending}
			isOpen
			onOpenChange={(open) => !open && onClose()}
		>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-100">
					<Modal.CloseTrigger isDisabled={deletion.isPending} />
					<Modal.Header>
						<Modal.Heading>Delete API Key</Modal.Heading>
						<p className="text-sm text-muted">
							Are you sure you want to delete the API key <b>{apiKey.name}</b>? This action cannot be undone.
						</p>
					</Modal.Header>
					<Modal.Footer>
						<Button isDisabled={deletion.isPending} onPress={onClose} variant="secondary">
							Cancel
						</Button>
						<Button isPending={deletion.isPending} onPress={handleDelete} variant="danger">
							{deletion.isPending ? "Deleting..." : "Delete"}
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}

interface DeleteApiKeyDialogProps {
	readonly apiKey: ApiKey;
	onClose(): void;
}
