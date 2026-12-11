import { defineWranglerConfig } from "wrangler/experimental-config";

// The site has no Worker code: `cf` only uses Wrangler to package the static export that `pnpm run build` leaves here.
export default defineWranglerConfig({
	assetsDirectory: "./dist/public",
	types: { generate: false },
});
