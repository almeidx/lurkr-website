import { Spinner } from "@heroui/react";

// Shown while the preview's code loads, and then while its message does
export function PreviewSpinner() {
	return <Spinner aria-label="Loading the preview" className="mx-auto my-8 block" />;
}
