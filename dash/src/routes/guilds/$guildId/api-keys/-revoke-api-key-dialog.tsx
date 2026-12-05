import { Button, Modal, toast } from "@heroui/react";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/lib/api.ts";
import type { Snowflake } from "@/utils/discord-cdn.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";
import type { GuildApiKey } from "./-actions.ts";

export function RevokeApiKeyDialog({ apiKey, guildId, onOpenChange }: RevokeApiKeyDialogProps) {
	const router = useRouter();
	const [isRevoking, setIsRevoking] = useState(false);

	async function handleRevoke() {
		setIsRevoking(true);

		try {
			await api.delete(`guilds/${guildId}/keys/${apiKey.id}`);
			onOpenChange(false);
		} catch (error) {
			toast.danger(extractErrorMessage(error, "Failed to revoke the API key's access."));
			setIsRevoking(false);
		}

		// Also after a failure: the key may have been revoked or deleted in the meantime
		await router.invalidate();
	}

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
						<Button isPending={isRevoking} onPress={handleRevoke} variant="danger">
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
