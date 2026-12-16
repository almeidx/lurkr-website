import { Button, Modal, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ApiKey } from "@/modules/profile/api-types.ts";
import { deleteApiKey, invalidateGuildsOfApiKey, userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function DeleteApiKeyDialog({ apiKey, onClose }: DeleteApiKeyDialogProps) {
	const queryClient = useQueryClient();
	const deletion = useMutation({
		mutationFn: async () => deleteApiKey(apiKey.id),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to delete API key.")),
		onSuccess: () => {
			onClose();
			void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
			invalidateGuildsOfApiKey(
				queryClient,
				apiKey.guildAccess.map((access) => access.guildId),
			);
		},
	});

	return (
		<Modal.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-100">
					<Modal.CloseTrigger />
					<Modal.Header>
						<Modal.Heading>Delete API Key</Modal.Heading>
						<p className="text-sm text-muted">
							Are you sure you want to delete the API key <b>{apiKey.name}</b>? This action cannot be undone.
						</p>
					</Modal.Header>
					<Modal.Footer>
						<Button onPress={onClose} variant="secondary">
							Cancel
						</Button>
						<Button isDisabled={deletion.isPending} onPress={() => deletion.mutate()} variant="danger">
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
