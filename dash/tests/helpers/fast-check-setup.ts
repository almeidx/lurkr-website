import * as fc from "fast-check";

// The same cases on every run, so that a pull request only fails for what it changed. To look for new ones:
// FAST_CHECK_SEED=$RANDOM FAST_CHECK_RUNS=10000 pnpm test
fc.configureGlobal({
	numRuns: Number(process.env.FAST_CHECK_RUNS ?? 200),
	seed: Number(process.env.FAST_CHECK_SEED ?? 1),
});
