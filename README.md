<p align="center">
  <a href="https://uistacks.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png">
      <img alt="UI Stacks components for AI agents. 76 free, animated React components, MIT licensed." src="./.github/assets/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-18181b?style=flat-square"></a>
  <a href="https://uistacks.dev/docs/installation"><img alt="shadcn registry" src="https://img.shields.io/badge/shadcn-registry-18181b?style=flat-square"></a>
  <img alt="React 19.2+" src="https://img.shields.io/badge/React-19.2%2B-18181b?style=flat-square">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind%20CSS-4-18181b?style=flat-square">
  <a href="#components"><img alt="76 free components" src="https://img.shields.io/badge/free%20components-76-2f6bff?style=flat-square"></a>
  <a href="https://github.com/nazmijavier/uistacks"><img alt="GitHub stars" src="https://img.shields.io/github/stars/nazmijavier/uistacks?style=flat-square&color=18181b"></a>
</p>

<p align="center">
  <a href="https://uistacks.dev"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/components"><b>Components</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/docs"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/docs/ai"><b>Using with AI</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/pricing"><b>Pro</b></a>
</p>

**UI Stacks components for AI agents.** Animated React components for the screens people build most: AI chat and agent flows, dashboards and charts, forms and checkout. They are written in TypeScript with Tailwind CSS and Motion, and come in Light and Dark.

This repository holds the free set: **76 components under the MIT license**, one `.tsx` file each. Copy a file, add it through the shadcn CLI, or ask your coding agent to install it. Every component also has a live demo, a props table, accessibility notes and a ready-made agent prompt at [uistacks.dev](https://uistacks.dev).

## Why UI Stacks

- **Built to be used by agents.** Each component page has a prompt you can paste into Claude Code, Cursor, Codex or Copilot. A shadcn registry, an MCP server and a Claude Code skill let your agent find and add components by name.
- **Every component moves.** Entrances, state changes, reordering and counters are animated with Motion, and each one falls back to a calm version when the system asks for reduced motion.
- **Light, Dark and accessible.** Both themes ship in the box. Interactive parts work from the keyboard and carry labels for screen readers.
- **Your tokens, your files.** Colors, radii and shadows come from one small set of CSS variables in [`styles/tokens.css`](styles/tokens.css). The components live in your repo, so you can edit any line.

## Showcase

A few of the free components, captured from their demos on [uistacks.dev](https://uistacks.dev). Click any of them for the live version, the props and the code.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/approval-request"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/approval-request-dark.png">
<img alt="Approval request: an agent asks to pay three invoices, showing the tool, amount and payees, then the request is allowed once" src="./.github/assets/showcase/approval-request.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/approval-request"><b>Approval request</b></a><br>
<sub>Stops an agent before a risky step: risk level, expiry and details, then Allow once, Always allow or Deny.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/branch-switcher"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/branch-switcher-dark.png">
<img alt="Branch switcher: a chat answer flips between three regenerated versions while a new one is written" src="./.github/assets/showcase/branch-switcher.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/branch-switcher"><b>Branch switcher</b></a><br>
<sub>Flip between regenerated answers with the arrows or the keyboard while a fresh version writes in.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/leaderboard"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/leaderboard-dark.png">
<img alt="Leaderboard: sales reps reorder as the period changes from Week to Month to All" src="./.github/assets/showcase/leaderboard.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/leaderboard"><b>Leaderboard</b></a><br>
<sub>Ranked rows slide into their new places when the period changes, each with an up or down marker.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/donut-chart"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/donut-chart-dark.png">
<img alt="Donut chart: revenue by channel, with each slice taking focus in turn and the center value following it" src="./.github/assets/showcase/donut-chart.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/donut-chart"><b>Donut chart</b></a><br>
<sub>Slices sweep around the ring, and the number in the middle follows the slice in focus.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/otp-input"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/otp-input-dark.png">
<img alt="OTP input: a six digit code is typed in, checked and accepted" src="./.github/assets/showcase/otp-input.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/otp-input"><b>OTP input</b></a><br>
<sub>Six boxes that accept a typed or pasted code, check it and confirm the sign-in.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/rating"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/rating-dark.png">
<img alt="Rating: stars fill in half steps with a label that changes from Good to Great to Excellent, then the rating is posted" src="./.github/assets/showcase/rating.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/rating"><b>Rating</b></a><br>
<sub>Stars in whole or half steps with a live word for each score, and a second tap to clear.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/tree-view"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/tree-view-dark.png">
<img alt="Tree view: a file explorer opens folders one by one, with change badges and a path at the bottom" src="./.github/assets/showcase/tree-view.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/tree-view"><b>Tree view</b></a><br>
<sub>Folders that open from the mouse or the arrow keys, with change counts and the current path.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/confetti"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/confetti-dark.png">
<img alt="Confetti: an invoice is marked as paid and paper confetti bursts over the card" src="./.github/assets/showcase/confetti.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/confetti"><b>Confetti</b></a><br>
<sub>A burst of paper for moments that earned it, drawn on a single canvas with no extra packages.</sub>
</td>
</tr>
</table>

## Install

The components need **React 19.2 or later**, **Tailwind CSS 4**, and two packages: `motion` and `lucide-react`.

### Copy the file

1. Install the two packages:

   ```bash
   npm install motion lucide-react
   ```

2. Paste [`styles/tokens.css`](styles/tokens.css) into your global CSS, after `@import "tailwindcss";`. Dark mode turns on under any `.dark` parent.

3. Copy a component from [`components/`](components) into your app, then import it where you need it.

### With the shadcn CLI

```bash
npx shadcn add https://uistacks.dev/r/approval-request
```

Swap `approval-request` for any component name. To use short names, add the registry once to `components.json`:

```json
{
  "registries": {
    "@uistacks": "https://uistacks.dev/r/{name}.json"
  }
}
```

Then run `npx shadcn add @uistacks/<name>`. The same registry works with the shadcn MCP server.

### With your coding agent

- **Prompt.** Open any component on [uistacks.dev](https://uistacks.dev), press **Copy prompt** and paste it into Claude Code, Cursor, Codex or Copilot. The prompt tells the agent what to install and how to wire it up.
- **Skill.** Add the UI Stacks skill so your agent checks the library before it writes new UI:

  ```bash
  npx skills add https://uistacks.dev
  ```

  The skill lives in [`skills/uistacks`](skills/uistacks/SKILL.md). It covers searching, installing and the tokens that keep new screens consistent.
- **MCP server.** Connect `https://uistacks.dev/mcp` so your agent can search components and get install commands by itself. In Claude Code:

  ```bash
  claude mcp add --transport http uistacks https://uistacks.dev/mcp
  ```

  Setup for Cursor, VS Code and Codex is in [Using with AI](https://uistacks.dev/docs/ai).

## Components

All 76 free components, grouped the same way as on the site. Each name links to its live page; the source sits in `components/<category>/<name>.tsx`.

| Category | Components | Source |
| --- | --- | --- |
| **AI Chat** (7) | [Message](https://uistacks.dev/components/message) · [Citation](https://uistacks.dev/components/citation) · [Suggestions](https://uistacks.dev/components/suggestions) · [Feedback](https://uistacks.dev/components/feedback) · [Starter cards](https://uistacks.dev/components/starter-cards) · [Citation row](https://uistacks.dev/components/citation-row) · [Branch switcher](https://uistacks.dev/components/branch-switcher) | [`ai-chat/`](components/ai-chat) |
| **AI Agents** (1) | [Approval request](https://uistacks.dev/components/approval-request) | [`ai-agents/`](components/ai-agents) |
| **Actions** (5) | [Button](https://uistacks.dev/components/button) · [Icon button](https://uistacks.dev/components/icon-button) · [Split button](https://uistacks.dev/components/split-button) · [Bell button](https://uistacks.dev/components/bell-button) · [Copy button](https://uistacks.dev/components/copy-button) | [`actions/`](components/actions) |
| **Text entry** (13) | [Input](https://uistacks.dev/components/input) · [Textarea](https://uistacks.dev/components/textarea) · [Chip input](https://uistacks.dev/components/chip-input) · [Currency input](https://uistacks.dev/components/currency-input) · [Password input](https://uistacks.dev/components/password-input) · [OTP input](https://uistacks.dev/components/otp-input) · [Inline edit](https://uistacks.dev/components/inline-edit) · [Number input](https://uistacks.dev/components/number-input) · [Search input](https://uistacks.dev/components/search-input) · [Phone input](https://uistacks.dev/components/phone-input) · [Time input](https://uistacks.dev/components/time-input) · [Copy field](https://uistacks.dev/components/copy-field) · [Expanding search](https://uistacks.dev/components/expanding-search) | [`text-entry/`](components/text-entry) |
| **Choice** (9) | [Checkbox](https://uistacks.dev/components/checkbox) · [Radio group](https://uistacks.dev/components/radio-group) · [Switch](https://uistacks.dev/components/switch) · [Combobox](https://uistacks.dev/components/combobox) · [Quantity stepper](https://uistacks.dev/components/quantity-stepper) · [Rating](https://uistacks.dev/components/rating) · [Filter chips](https://uistacks.dev/components/filter-chips) · [Step slider](https://uistacks.dev/components/step-slider) · [Theme toggle](https://uistacks.dev/components/theme-toggle) | [`choice/`](components/choice) |
| **Navigation** (5) | [Tabs](https://uistacks.dev/components/tabs) · [Accordion](https://uistacks.dev/components/accordion) · [Pagination](https://uistacks.dev/components/pagination) · [Breadcrumbs](https://uistacks.dev/components/breadcrumbs) · [Tree view](https://uistacks.dev/components/tree-view) | [`navigation/`](components/navigation) |
| **Overlays** (2) | [Tooltip](https://uistacks.dev/components/tooltip) · [Popover](https://uistacks.dev/components/popover) | [`overlays/`](components/overlays) |
| **Feedback** (8) | [Badge](https://uistacks.dev/components/badge) · [Progress](https://uistacks.dev/components/progress) · [Skeleton](https://uistacks.dev/components/skeleton) · [Empty state](https://uistacks.dev/components/empty-state) · [Alert banner](https://uistacks.dev/components/alert-banner) · [Priority icon](https://uistacks.dev/components/priority-icon) · [Status icon](https://uistacks.dev/components/status-icon) · [Date chip](https://uistacks.dev/components/date-chip) | [`feedback/`](components/feedback) |
| **Data display** (10) | [Kbd](https://uistacks.dev/components/kbd) · [Avatar](https://uistacks.dev/components/avatar) · [Stat card](https://uistacks.dev/components/stat-card) · [Code block](https://uistacks.dev/components/code-block) · [Avatar stack](https://uistacks.dev/components/avatar-stack) · [Leaderboard](https://uistacks.dev/components/leaderboard) · [Timeline](https://uistacks.dev/components/timeline) · [Sortable list](https://uistacks.dev/components/sortable-list) · [Audio player](https://uistacks.dev/components/audio-player) · [Rolling number](https://uistacks.dev/components/rolling-number) | [`data-display/`](components/data-display) |
| **Charts** (4) | [Grouped bar](https://uistacks.dev/components/grouped-bar) · [Compare bars](https://uistacks.dev/components/compare-bars) · [Ring stats](https://uistacks.dev/components/ring-stats) · [Donut chart](https://uistacks.dev/components/donut-chart) | [`charts/`](components/charts) |
| **Marketing** (11) | [Announcement pill](https://uistacks.dev/components/announcement-pill) · [Copy-prompt box](https://uistacks.dev/components/copy-prompt-box) · [Newsletter signup](https://uistacks.dev/components/newsletter-signup) · [Changelog entry](https://uistacks.dev/components/changelog-entry) · [Metric strip](https://uistacks.dev/components/metric-strip) · [CTA banner](https://uistacks.dev/components/cta-banner) · [Feature tabs](https://uistacks.dev/components/feature-tabs) · [Stats band](https://uistacks.dev/components/stats-band) · [Sticky signup](https://uistacks.dev/components/sticky-signup) · [Testimonial wall](https://uistacks.dev/components/testimonial-wall) · [Waitlist form](https://uistacks.dev/components/waitlist-form) | [`marketing/`](components/marketing) |
| **Effects** (1) | [Confetti](https://uistacks.dev/components/confetti) | [`effects/`](components/effects) |

## Want more? UI Stacks Pro

The free set is a slice of the full library. **UI Stacks Pro** adds 373 more components, 63 blocks and 10 full app templates (449 components and 74 blocks in all), installed with the same CLI and MCP server once you have a license key. Pro code is not in this repository. See plans at [uistacks.dev/pricing](https://uistacks.dev/pricing).

## Contributing

Bug reports and ideas are welcome in [Issues](../../issues). Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

The components in this repository are [MIT licensed](LICENSE). Pro components, blocks and templates are covered by the [UI Stacks license](https://uistacks.dev/license).

## Credits

Created by [Meya Lab Studio](https://meyalab.com) and Nazday ([@nazmijavierl](https://x.com/nazmijavierl)).
