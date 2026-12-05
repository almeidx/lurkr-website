import { Toast } from "@heroui/react";

export function ToastRegion() {
	// Above the cookie notice (z-100003), which is above modals
	return <Toast.Provider className="z-100004" placement="bottom end" />;
}
