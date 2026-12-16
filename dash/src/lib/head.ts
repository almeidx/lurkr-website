/** A page's title as the window shows it. */
export function pageTitle(title: string) {
	return `${title} • Lurkr`;
}

export function pageHead({ description, title }: { readonly description: string; readonly title: string }) {
	return {
		meta: [{ title: pageTitle(title) }, { content: description, name: "description" }],
	};
}
