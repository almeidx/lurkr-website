import { Button, Modal, toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { GuildApiKey } from "@/modules/dashboard/api-keys/api-types.ts";
import { guildApiKeysQueryOptions, revokeGuildApiKey } from "@/modules/dashboard/api-keys/api.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

export function RevokeApiKeyDialog({ apiKey, guildId, onOpenChange }: RevokeApiKeyDialogProps) {
	const queryClient = useQueryClient();
	const revoke = useMutation({
		mutationFn: async () => revokeGuildApiKey(guildId, apiKey.id),
		onError: (error) => toast.danger(extractErrorMessage(error, "Failed to revoke the API key's access.")),
		onSettled: () => {
			// Also after a failure: the key may have been revoked or deleted in the meantime
			void queryClient.invalidateQueries({ queryKey: guildApiKeysQueryOptions(guildId).queryKey });
		},
		onSuccess: () => onOpenChange(false),
	});
	// The dialog stays pending once revoked, until it has closed
	const isRevoking = revoke.isPending || revoke.isSuccess;

	return (
		<Modal.Backdrop isOpen onOpenChange={onOpenChange}>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-100">
					<Modal.CloseTrigger />
					<Modal.Header>
						<Modal.Heading>Revoke API Key Access</Modal.Heading>
						<p className="text-sm text-muted">
							The API key <b>{apiKey.name}</b> will no longer be able to access this server. The key itself is not
							deleted, and its owner can grant it access again as long as they own this server or have the Administrator
							permission in it.
						</p>
					</Modal.Header>
					<Modal.Footer>
						<Button onPress={() => onOpenChange(false)} variant="secondary">
							Cancel
						</Button>
						<Button isPending={isRevoking} onPress={() => revoke.mutate()} variant="danger">
							{isRevoking ? "Revoking…" : "Revoke"}
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}

interface RevokeApiKeyDialogProps {
	readonly apiKey: GuildApiKey;
	readonly guildId: Snowflake;
	onOpenChange(open: boolean): void;
}
