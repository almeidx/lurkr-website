# UI guidelines

Prefer existing HeroUI v3 and Tailwind patterns when they meet the interaction
and accessibility requirements. Reuse local wrappers before adding another
component abstraction.

HeroUI's standard `Tooltip` is not tap-accessible on mobile. For content that
must be available on touch devices, use the existing wrapper:

```ts
import { ResponsiveTooltip } from "@/components/responsive-tooltip.tsx";
```

## Edge lines

Set in the gridlines pass of 2026-12-05. Keep new rows on these lines and fix
misses in the container's padding, not with a margin on one item.

- **Frame:** the navbar, the footer and the guild dashboard share the
  container's 16px inset. The leaderboard is narrower on purpose (`max-w-6xl`),
  so a row's name and numbers stay close. Measure ink, not boxes: the logo artwork
  has empty space around it and is pulled out by `-ml-1.5`, and a ghost button
  at the edge is pulled out by its own padding so its icon or label ends on
  the line (the mobile menu button, the leaderboard sort button, the API key
  row actions).
- **Footer:** the logo, the column headings and the social links are centred
  on the first row's line.
- **Dashboard sidebar and mobile menu:** nav icons are centred on the server
  picker's icon and labels start where its name starts (`pl-5`, `gap-5`). The
  "Menu" heading and the section labels start on the icon column. The gutter
  on either side of the sidebar's divider is 32px.
- **Section cards:** text and full-width fields share the card padding (24px
  on settings pages, 16px on leaderboard sidebar cards). Panels stacked in one
  column share one padding (the calculator's result cards).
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
