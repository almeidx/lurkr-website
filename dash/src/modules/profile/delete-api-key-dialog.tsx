import { Button, Modal, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api.ts";
import { userApiKeysQueryOptions } from "@/modules/profile/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

export function DeleteApiKeyDialog({ keyId, keyName, open, onOpenChange }: DeleteApiKeyDialogProps) {
	const queryClient = useQueryClient();
	const deletion = useMutation({
		mutationFn: async () => api.delete(`users/@me/keys/${keyId}`),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to delete API key.")),
		onSuccess: () => {
			onOpenChange(false);
			void queryClient.invalidateQueries({ queryKey: userApiKeysQueryOptions().queryKey });
		},
	});

	return (
		<Modal.Backdrop isOpen={open} onOpenChange={onOpenChange}>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-100">
					<Modal.CloseTrigger />
					<Modal.Header>
						<Modal.Heading>Delete API Key</Modal.Heading>
						<p className="text-sm text-muted">
							Are you sure you want to delete the API key <b>{keyName}</b>? This action cannot be undone.
						</p>
					</Modal.Header>
					<Modal.Footer>
						<Button onPress={() => onOpenChange(false)} variant="secondary">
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
	keyId: string;
	keyName: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}
