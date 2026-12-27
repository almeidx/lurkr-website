# Data fetching

The dashboard reads its data through TanStack Query, with the router's SSR
integration (`setupRouterSsrQueryIntegration` in `dash/src/router.tsx`)
streaming what the server resolved into the browser's cache.

## The query client

Get it from the router context in a `loader`/`beforeLoad`
(`context.queryClient`) and from `useQueryClient()` in a component. Never
import a module-level client: `getQueryClient()` in
`dash/src/lib/query-client.ts` makes a new one for every request on the
server, where a shared one would serve one user's data into another user's
HTML.

The default `staleTime` (one minute) must outlive the gap between the server
resolving a query and the browser hydrating it, or the browser fetches it a
second time. Only successful queries are streamed to the browser: a failed one
is fetched again there.

## Query options

Each resource has one `xQueryOptions(…)` factory in the `api.ts` of the module
that owns it (`guildSettingsQueryOptions` in
`dash/src/modules/dashboard/api.ts`), and every reader shares it. The `queryFn` calls a server function, so the
user's token stays on the server, and resolves to the API's response as sent:
derive form values and rows from it in render.

Keys start with the resource, then its ids
(`["guilds", guildId, "settings"]`), so a shorter key is the prefix a write
invalidates to reach everything under it. `queryKeys` in
`dash/src/lib/query-keys.ts` holds the roots that more than one module builds
on (`queryKeys.currentUser()`, `queryKeys.guild(guildId)`). A module builds
its own keys from them beside its query options, in its `api.ts`, and exports
a key only when something else invalidates or extends it (`guildKeys` in
`dash/src/modules/dashboard/api.ts`). Never write a key as an inline array
where it is read or invalidated: a factory's `queryKey` and an invalidation
then can't drift apart.

Key a query under what it is derived from, so one invalidation reaches it: the
overview and the message previews are worked out from a guild's settings and
sit under `guildKeys.settings(guildId)`, which `invalidateGuildSettings`
cancels and invalidates after every write to them. Give a resource with pages
or filters a key without them, which reaches every one of them
(`guildMemberCountsKey(guildId)` for `guildMemberCountsQueryOptions`). A
leaderboard is keyed by what its URL names it by, a guild's id or its vanity,
so a write can't tell which keys hold it: follow one with
`invalidateLeaderboards`.

## Loading a page

Every navigation shows the next page's pending component at once
(`defaultPendingMs: 0`): its skeleton, or `PagePending` by default. Then:

- **A page that streams** starts its query in the `loader` without waiting for
  it, and reads it with `useSuspenseQuery`. The server sends the page's shell
  first and the data when it resolves.

  ```ts
  loader: ({ context, params }) => prefetch(context.queryClient, importStatusQueryOptions(params.guildId)),
  pendingComponent: DashboardPageSkeleton,
  ```

- **A page the browser renders** has `ssr: "data-only"` on its route: the
  server loads the data and sends it with the page's pending component, and the
  browser renders the page from it. Its `loader` waits for the query with
  `prefetchSettled`, so the data is in the browser before the page renders
  there and asks for it. The guild settings forms are: each renders a control
  for every role, channel and reward of the guild, which costs the Worker more
  CPU time than a request is given. Member Growth is too: its charts only draw
  in the browser, and the rest of it cost the Worker half again as much CPU
  time as sending its data. Only for pages behind sign-in, which nothing
  indexes.

  ```ts
  loader: async ({ context, params }) =>
  	prefetchSettled(context.queryClient, guildSettingsQueryOptions(params.guildId)),
  pendingComponent: DashboardPageSkeleton,
  ssr: "data-only",
  ```

- **A page that waits** for its data in the `loader`
  (`await context.queryClient.query(options)`) when the response depends on it:
  a status code (a `notFound()` or `redirect()` the data decides), or the
  `head` of an indexable page. The leaderboard and the guild layout wait.

`defaultPreloadStaleTime` is 0: a preload always runs the loader, and the
query's own `staleTime` decides whether that fetches. Don't give routes a
`staleTime` of their own.

## Writes

A write (a `useMutation`, or a form's `onSubmit`) calls its server function,
or a function of the module's `api.ts` that uses `api` from the browser where
the request must come from there (a file upload), then brings the cache in
line: `queryClient.invalidateQueries({
queryKey })` for what it changed, `queryClient.setQueryData` when the response
is the new data, or `queryClient.query({ ...options, staleTime: 0 })` when it
needs the saved data at once (a settings form resetting to what was saved).
Use `router.invalidate()` only for data that is still route loader data (the
root route's document state).

A server function whose request the API may refuse returns the refusal as
data, an `ActionResult` built by `refusalAsData` in
`dash/src/lib/action-result.ts`, so the message reaches the user instead of a
digest. A `mutationFn` passes that result through `accepted`, which throws the
refusal again in the browser: `onSuccess` then means the write went through,
and `onError` handles every failure. A read that a signed-out visitor may make
resolves to `null` for them with `signedInOrNull` from `dash/src/lib/api.ts`.

## Requests from the browser

A query that only the browser makes, such as a check while typing, may call
the API directly with `api` from `dash/src/lib/api.ts`, in a query options
factory of the module's `api.ts` like any other: the browser sends the token
cookie itself. Put what it depends on in the key, and pass the `signal`
from the query function to ky, so a superseded request is cancelled and can
never overwrite a newer answer. Debounce the input, not the query.

The status of a leveling import, which is polled, and the leveling export are
read that way too, by `getOptionalLevelingResource`: it saves a request to the
Worker for each read the browser makes. Their pages still load them on the
server first, where `api` forwards the token.

## Search params

A route declares its search params with a valibot schema as `validateSearch`.
A param that is missing or invalid reads as its default, never as an error;
helpers are in `dash/src/utils/search-params.ts` (`searchPage`).
