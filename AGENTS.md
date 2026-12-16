# Lurkr Website

This pnpm monorepo contains the Lurkr dashboard (`dash/`), documentation site
(`docs/`), and shared source files (`shared/`). The dashboard uses TanStack
Start, while the documentation site uses Fumadocs Press with Waku. Both are
built with Vite, deployed to Cloudflare Workers and published under `lurkr.gg`.

Use `README.md` for local setup and the root `package.json` for current scripts.
Keep changes within the owning application unless a behavior is deliberately
shared.

## Project-specific guidance

- [Code standards](.agents/rules/code-standards.md) — validation and formatting
- [Architecture](.agents/rules/architecture.md) — application boundaries, the
  dashboard's modules and layers, routing
- [UI guidelines](.agents/rules/ui-guidelines.md) — shared component choices
- [Documentation](.agents/rules/documentation.md) — MDX formatting and links
- [Data fetching](.agents/rules/data-fetching.md) — TanStack Query, loaders,
  streaming and search params
- [Forms](.agents/rules/forms.md) — TanStack Form and schemas
