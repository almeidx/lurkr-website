import { useVersionCheck } from "@almeidx/version-check-react";
import { Alert, Button } from "@heroui/react";

export function VersionChecker({ initialVersion }: { readonly initialVersion: string }) {
	const { updateAvailable } = useVersionCheck({ currentVersion: initialVersion });

	if (!updateAvailable) {
		return null;
	}

	return (
		<div className="fixed bottom-4 left-4 z-100002 max-w-md">
			<Alert>
				<Alert.Indicator />
				<Alert.Content>
					<Alert.Title>An update is available</Alert.Title>
					<Alert.Description>Reload the page to get the latest version of this website.</Alert.Description>
					<Button className="mt-3" onPress={() => window.location.reload()} size="sm">
						Reload
					</Button>
				</Alert.Content>
			</Alert>
		</div>
	);
}
