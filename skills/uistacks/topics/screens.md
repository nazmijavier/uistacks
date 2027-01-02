# Composing a screen

Read this when you build a whole page or section, or put several UI Stacks items together.

## Start from the biggest piece that fits

1. Cards that carry a whole job first: an approval request, a leaderboard, a chart, a timeline, a stat card.
2. Then the controls around them: tabs, filters, inputs, buttons.
3. Write the layout between them yourself, with the tokens.

Components import each other from `@/components/uistacks/<name>`, so keep those files where they are; change what a
component shows, not its markup.

## Layout and spacing

- Page padding 24 to 32 px; gaps between cards 16 px; padding inside a card 16 to 24 px, the same on every side.
- Cards: `bg-surface`, radius about 20, `shadow-[var(--shadow-card)]`. Don't add a `border` class: the card shadow
  already draws the edge where the look has one. A card with a title has a header row (title left, one action
  right) above its content.
- Line up edges: cards in a row share a height (`items-stretch`), and their headers sit on one baseline.
- No empty stretched areas. If a panel is taller than its content, let it hug the content or give it more content.
- Below 1024 px, go to one column. Check at 375 px wide: nothing clipped, no sideways scroll.

## Every state, not only the happy one

A screen with data also needs:

- **Loading**: placeholder rows in the shape of the content (the `skeleton` component).
- **Empty**: one line that says what will show here and, when it helps, one button to add the first item (the
  `empty-state` component). Text only, no illustration.
- **Error**: what went wrong in plain words and a Retry action.
- **Done or success**: say what happened ("Invoice sent to Maya"), then get out of the way.

Read the component's props first: some take a status (for example `idle`, `running`, `failed`) and draw these states
themselves.

## Content

- Realistic data: real-looking names, amounts and dates. Totals must add up.
- Numbers in tables and stats: `tabular-nums`, right-aligned in columns.
- Keep labels short and in sentence case. Don't cut important text with an ellipsis; let it wrap or shorten the words.
