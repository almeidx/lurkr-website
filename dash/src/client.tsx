// Must stay the first import: ES modules evaluate in import order, and the client build's `strictExecutionOrder`
// (vite.config.ts) keeps that order across chunks, so the polyfills patch the globals before any app or library module
// runs.
import "@/polyfills.ts";
import { StartClient } from "@tanstack/react-start/client";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";

startTransition(() => {
	hydrateRoot(
		document,
		<StrictMode>
			<StartClient />
		</StrictMode>,
	);
});
