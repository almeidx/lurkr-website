export function InlineError({ error }: { readonly error: string | null }) {
	return error && <p className="text-sm text-danger-soft-foreground">{error}</p>;
}
