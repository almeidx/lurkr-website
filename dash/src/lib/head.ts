export function pageHead({ description, title }: { readonly description: string; readonly title: string }) {
	return {
		meta: [{ title: `${title} • Lurkr` }, { content: description, name: "description" }],
	};
}
