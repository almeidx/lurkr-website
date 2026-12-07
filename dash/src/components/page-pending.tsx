import { Spinner } from "@heroui/react";

/** What a page without a skeleton of its own shows while its code or data loads. */
export function PagePending() {
	return (
		<div aria-busy className="flex flex-1 items-center justify-center py-24">
			<Spinner aria-label="Loading" size="lg" />
		</div>
	);
}
