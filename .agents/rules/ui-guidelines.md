# UI guidelines

Prefer existing HeroUI v3 and Tailwind patterns when they meet the interaction
and accessibility requirements. Reuse local wrappers before adding another
component abstraction.

HeroUI's standard `Tooltip` is not tap-accessible on mobile. For content that
must be available on touch devices, use the existing wrapper:

```ts
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";
```

## Look

The site wears the cut lettering of the logo. Colours are tokens in
`dash/src/styles/theme.css`, each set for both schemes; the shapes are classes in
`dash/src/styles/diecut.css`. `docs/src/app.css` repeats the tokens for the docs.

- **Headings:** `CutHeading` sizes 1 and 2 for H1 and H2, HeroUI's
  `typographyVariants` from H3 down. Cut lettering is for the site's own fixed
  text: it sets everything in capitals and breaks emoji and other scripts, so
  names of users and servers take `typographyVariants` at any level.
- **Logo:** `LurkrMark` draws it. `palette` gives it a plan's colours.
- **Icons:** the Gravity UI set (`~icons/gravity-ui/*`), as HeroUI does. Discord
  keeps its own logo.
- **Announcements and warnings:** `Announcement`, at the top of a page.
- **Page content:** every page, its skeleton and its error render their own
  `<main id="content">`, the target of the "Skip to content" link. In the dashboard
  that is `DashboardPage`, not the frame around it. Something new that sticks to an
  edge of the window needs its room in the `scroll-padding` of `globals.css`, or it
  covers what gets the focus.
- **Focus:** `focus-ring` is coral with a navy line inside it. Coral alone does not
  stand out on the light pages.
- **Text on colour:** 4.5:1 in both schemes. Coral, yellow and mint are fills, not
  text colours; use the `*-soft-foreground` tokens for coloured text.

### Dashboard

- A new page goes in `sections.ts` with one of the groups; both menus and the
  overview follow from it.
- A page is a stack of `Section`s that are siblings. Each is one solid colour of
  the logo's fade, from its place in the stack, and a `Separator` parts two options
  inside one.
- **Corners:** `rounded-3xl` for a card, `--row-radius` for a row on a section, and
  `rounded-field` for a box among the options of a row.
- A state is always told in words next to its icon and colour.
- `SettingsForm` keeps its save button in the dock at the bottom of the window.

## Edge lines

Keep new rows on these lines and fix misses in the container's padding, not with a
margin on one item.

- **Frame:** the navbar, the footer and every page share the container's 16px
  inset. A ghost button at the edge is pulled out by its own padding so its icon or
  label ends on the line (the mobile menu button, the leaderboard sort button, the
  API key row actions).
- **Dashboard sidebar:** the links, the picker and the premium button share the
  card's 12px padding, and the group names start on the icon column.
- **Section cards:** the section's name, its text and its full-width fields share
  one start line.
- **Side-by-side columns:** their first lines of text share a centre line
  (the leaderboard's column headings and the first sidebar card's title).
- **Menus:** a dropdown opened from a trigger ends on the trigger's trailing
  edge (`placement="bottom end"`) or matches its width.
- **Value lists:** a value followed by its targets keeps the values one width,
  so the targets start on one line (leaderboard role rewards and multipliers
  share a grid; the rows of a dashboard `EntryList` give their value one
  width).
- **Disclosures:** the panel a full-width button opens shares the button's
  edges (`-mx-2` on `Disclosure.Body`).
