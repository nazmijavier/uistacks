<p align="center">
  <a href="https://uistacks.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png">
      <img alt="UI Stacks components for AI agents" src="./.github/assets/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-18181b?style=flat-square"></a>
  <a href="https://uistacks.dev/docs/installation"><img alt="shadcn registry" src="https://img.shields.io/badge/shadcn-registry-18181b?style=flat-square"></a>
  <img alt="React 19.2+" src="https://img.shields.io/badge/React-19.2%2B-18181b?style=flat-square">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind%20CSS-4-18181b?style=flat-square">
  <a href="#components"><img alt="73 free components" src="https://img.shields.io/badge/free%20components-73-2f6bff?style=flat-square"></a>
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

## Updated: Frost UI

<p align="center">
  <a href="https://uistacks.dev/components/frosting-chatbox"><img alt="Frost UI: frosted settings cards with a name field, select, radios, a slider, tabs, a checkbox and a switch, above a frosted chatbox; a cursor changes the settings, applies them and sends a message" src="./.github/assets/featured/frost-ui.gif" width="100%"></a>
</p>

**[Frost UI](https://uistacks.dev/components/frosting-chatbox)** is free: thirteen React components in one file, with ice at the edges. Type to melt the ice, send to scatter snowflakes, and see a listening line while you dictate. Copy [the file](components/ai-chat/frosting-chatbox.tsx) or install it like the others [below](#install).

**UI Stacks components for AI agents.** Animated React components for the screens people build most: AI chat and agent flows, dashboards and charts, forms and checkout. They are written in TypeScript with Tailwind CSS and Motion, and come in Light and Dark.

This repository holds the free set: **73 components under the MIT license**, one `.tsx` file each. Copy a file, add it through the shadcn CLI, or ask your coding agent to install it. Every component also has a live demo, a props table, accessibility notes and a ready-made agent prompt at [uistacks.dev](https://uistacks.dev).

## Why UI Stacks

- **Built to be used by agents.** Each component page has a prompt you can paste into Claude Code, Cursor, Codex or Copilot. A shadcn registry, an MCP server and an agent skill let your agent find and add components by name.
- **Every component moves.** Entrances, state changes, reordering and counters are animated with Motion, and each one falls back to a calm version when the system asks for reduced motion.
- **Light, Dark and accessible.** Both themes ship in the box. Interactive parts work from the keyboard and carry labels for screen readers.
- **Your tokens, your files.** Colors, radii and shadows come from one small set of CSS variables in [`styles/tokens.css`](styles/tokens.css). The components live in your repo, so you can edit any line.

## Showcase

### Featured

Whole screens built from UI Stacks components, the kind of stories the library is made for. These use <sup>Pro</sup> components, which are not in this repository; see [UI Stacks Pro](https://uistacks.dev/pricing).

<table>
<tr>
<td colspan="2" valign="top">
<a href="https://uistacks.dev/pricing"><img alt="AI agents screen: a run card ticks through its plan, a tool call streams its output, the context window fills and the agent's reasoning settles" src="./.github/assets/featured/ai-agents.gif" width="100%"></a>
<br><a href="https://uistacks.dev/pricing"><b>AI agents</b></a> <sup><a href="https://uistacks.dev/pricing">Pro</a></sup><br>
<sub>One agent run on one screen: the plan checks off step by step, a tool call streams its result, and the context window and reasoning update as it goes.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/pricing"><img alt="AI chat screen: a question is sent, the assistant reads four pages and answers with numbered sources" src="./.github/assets/featured/ai-chat.gif" width="100%"></a>
<br><a href="https://uistacks.dev/pricing"><b>AI chat</b></a> <sup><a href="https://uistacks.dev/pricing">Pro</a></sup><br>
<sub>A full answer cycle: the composer sends, the assistant searches and reads, and the reply lands with its sources attached.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/pricing"><img alt="AI ops screen: eval scores per prompt version, a live versus draft comparison, a traced run and guardrail hits" src="./.github/assets/featured/ai-ops.gif" width="100%"></a>
<br><a href="https://uistacks.dev/pricing"><b>AI ops</b></a> <sup><a href="https://uistacks.dev/pricing">Pro</a></sup><br>
<sub>Shipping a prompt change with evidence: eval scores per version, live against draft, a traced run and the guardrail hits to review.</sub>
</td>
</tr>
</table>

### Free components

Captured from their live demos on [uistacks.dev](https://uistacks.dev). Everything here installs from this repository. Click any of them for the live version, the props and the code.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/approval-request"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/approval-request-dark.gif">
<img alt="Approval request: an agent asks to pay three invoices, showing the tool, amount and payees, then the request is allowed once" src="./.github/assets/showcase/approval-request.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/approval-request"><b>Approval request</b></a><br>
<sub>Stops an agent before a risky step: risk level, expiry and details, then Allow once, Always allow or Deny.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/confetti"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/confetti-dark.gif">
<img alt="Confetti: an invoice is marked as paid and paper confetti bursts over the card" src="./.github/assets/showcase/confetti.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/confetti"><b>Confetti</b></a><br>
<sub>A burst of paper for moments that earned it, drawn on a single canvas with no extra packages.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/theme-toggle"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/theme-toggle-dark.gif">
<img alt="Theme toggle: a settings card switches between Light and Dark and the whole card follows" src="./.github/assets/showcase/theme-toggle.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/theme-toggle"><b>Theme toggle</b></a><br>
<sub>A Light and Dark switch, and the surface around it eases over to the new theme.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/stats-band"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/stats-band-dark.gif">
<img alt="Stats band: four headline numbers count up from zero under a short heading" src="./.github/assets/showcase/stats-band.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/stats-band"><b>Stats band</b></a><br>
<sub>Big numbers that count up from zero the first time they scroll into view.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/ring-stats"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/ring-stats-dark.gif">
<img alt="Ring stats: three goal rings fill toward their targets while the counts beside them rise" src="./.github/assets/showcase/ring-stats.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/ring-stats"><b>Ring stats</b></a><br>
<sub>Goal rings fill toward their targets while the numbers beside them tick up.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/leaderboard"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/leaderboard-dark.gif">
<img alt="Leaderboard: sales reps reorder as the period changes from Week to Month to All" src="./.github/assets/showcase/leaderboard.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/leaderboard"><b>Leaderboard</b></a><br>
<sub>Ranked rows slide into their new places when the period changes, each with an up or down marker.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/expanding-search"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/expanding-search-dark.gif">
<img alt="Expanding search: a search icon opens into a field and the invoice list filters as a query is typed" src="./.github/assets/showcase/expanding-search.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/expanding-search"><b>Expanding search</b></a><br>
<sub>An icon that opens into a search field, with the list narrowing as you type.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/bell-button"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/bell-button-dark.gif">
<img alt="Bell button: a header bell tips and rings as new updates arrive, its badge counting up" src="./.github/assets/showcase/bell-button.gif" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/bell-button"><b>Bell button</b></a><br>
<sub>A quiet header bell that tips, rings and shows a count when something new arrives.</sub>
</td>
</tr>
</table>

## Install

The components need **React 19.2 or later**, **Tailwind CSS 4** and the packages imported by each file.

### Copy the file

1. For Frost UI run `npm install meya-icons`. Its [single file](components/ai-chat/frosting-chatbox.tsx) exports `FrostingChatbox` and twelve controls: `FrostButton`, `FrostInput`, `FrostTextarea`, `FrostSelect`, `FrostCheckbox`, `FrostRadio`, `FrostSwitch`, `FrostSegmented`, `FrostSlider`, `FrostBadge`, `FrostTooltip` and `FrostCard`. For the other components run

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
- **Skill.** Add the UI Stacks skill so your agent builds new screens the UI Stacks way. It works in Claude Code, Cursor, Codex, Copilot and other agents that read skills:

  ```bash
  npx skills add https://uistacks.dev
  ```

  The skill lives in [`skills/uistacks`](skills/uistacks/SKILL.md): six steps (sketch, find, install, read the real props, wire, check) and topics on looks, screens, motion and the final checks. Over the MCP server, the `get_skill` tool returns it with nothing installed. More at [uistacks.dev/docs/skills](https://uistacks.dev/docs/skills).
- **MCP server.** Connect `https://uistacks.dev/mcp` so your agent can search components and get install commands by itself. In Claude Code:

  ```bash
  claude mcp add --transport http uistacks https://uistacks.dev/mcp
  ```

  Setup for Cursor, VS Code and Codex is in [Using with AI](https://uistacks.dev/docs/ai).

## Components

All 73 free components, grouped the same way as on the site. Each name links to its live page; the source sits in `components/<category>/<name>.tsx`.

| Category | Components | Source |
| --- | --- | --- |
| **AI Chat** (2) | [Frost UI](https://uistacks.dev/components/frosting-chatbox) · [Generation progress](https://uistacks.dev/components/generation-progress) | [`ai-chat/`](components/ai-chat) |
| **AI Agents** (1) | [Approval request](https://uistacks.dev/components/approval-request) | [`ai-agents/`](components/ai-agents) |
| **Actions** (5) | [Button](https://uistacks.dev/components/button) · [Icon button](https://uistacks.dev/components/icon-button) · [Split button](https://uistacks.dev/components/split-button) · [Bell button](https://uistacks.dev/components/bell-button) · [Copy button](https://uistacks.dev/components/copy-button) | [`actions/`](components/actions) |
| **Text entry** (13) | [Input](https://uistacks.dev/components/input) · [Textarea](https://uistacks.dev/components/textarea) · [Chip input](https://uistacks.dev/components/chip-input) · [Currency input](https://uistacks.dev/components/currency-input) · [Password input](https://uistacks.dev/components/password-input) · [OTP input](https://uistacks.dev/components/otp-input) · [Inline edit](https://uistacks.dev/components/inline-edit) · [Number input](https://uistacks.dev/components/number-input) · [Search input](https://uistacks.dev/components/search-input) · [Phone input](https://uistacks.dev/components/phone-input) · [Time input](https://uistacks.dev/components/time-input) · [Copy field](https://uistacks.dev/components/copy-field) · [Expanding search](https://uistacks.dev/components/expanding-search) | [`text-entry/`](components/text-entry) |
| **Choice** (9) | [Checkbox](https://uistacks.dev/components/checkbox) · [Radio group](https://uistacks.dev/components/radio-group) · [Switch](https://uistacks.dev/components/switch) · [Combobox](https://uistacks.dev/components/combobox) · [Quantity stepper](https://uistacks.dev/components/quantity-stepper) · [Rating](https://uistacks.dev/components/rating) · [Filter chips](https://uistacks.dev/components/filter-chips) · [Step slider](https://uistacks.dev/components/step-slider) · [Theme toggle](https://uistacks.dev/components/theme-toggle) | [`choice/`](components/choice) |
| **Navigation** (5) | [Tabs](https://uistacks.dev/components/tabs) · [Accordion](https://uistacks.dev/components/accordion) · [Pagination](https://uistacks.dev/components/pagination) · [Breadcrumbs](https://uistacks.dev/components/breadcrumbs) · [Tree view](https://uistacks.dev/components/tree-view) | [`navigation/`](components/navigation) |
| **Overlays** (2) | [Tooltip](https://uistacks.dev/components/tooltip) · [Popover](https://uistacks.dev/components/popover) | [`overlays/`](components/overlays) |
| **Feedback** (8) | [Badge](https://uistacks.dev/components/badge) · [Progress](https://uistacks.dev/components/progress) · [Skeleton](https://uistacks.dev/components/skeleton) · [Empty state](https://uistacks.dev/components/empty-state) · [Alert banner](https://uistacks.dev/components/alert-banner) · [Priority icon](https://uistacks.dev/components/priority-icon) · [Status icon](https://uistacks.dev/components/status-icon) · [Date chip](https://uistacks.dev/components/date-chip) | [`feedback/`](components/feedback) |
| **Data display** (11) | [Kbd](https://uistacks.dev/components/kbd) · [Avatar](https://uistacks.dev/components/avatar) · [Stat card](https://uistacks.dev/components/stat-card) · [Code block](https://uistacks.dev/components/code-block) · [Avatar stack](https://uistacks.dev/components/avatar-stack) · [Leaderboard](https://uistacks.dev/components/leaderboard) · [Timeline](https://uistacks.dev/components/timeline) · [Sortable list](https://uistacks.dev/components/sortable-list) · [Audio player](https://uistacks.dev/components/audio-player) · [Rolling number](https://uistacks.dev/components/rolling-number) · [Brand mark](https://uistacks.dev/components/brand-mark) | [`data-display/`](components/data-display) |
| **Charts** (4) | [Grouped bar](https://uistacks.dev/components/grouped-bar) · [Compare bars](https://uistacks.dev/components/compare-bars) · [Ring stats](https://uistacks.dev/components/ring-stats) · [Donut chart](https://uistacks.dev/components/donut-chart) | [`charts/`](components/charts) |
| **Marketing** (11) | [Announcement pill](https://uistacks.dev/components/announcement-pill) · [Copy-prompt box](https://uistacks.dev/components/copy-prompt-box) · [Newsletter signup](https://uistacks.dev/components/newsletter-signup) · [Changelog entry](https://uistacks.dev/components/changelog-entry) · [Metric strip](https://uistacks.dev/components/metric-strip) · [CTA banner](https://uistacks.dev/components/cta-banner) · [Feature tabs](https://uistacks.dev/components/feature-tabs) · [Stats band](https://uistacks.dev/components/stats-band) · [Sticky signup](https://uistacks.dev/components/sticky-signup) · [Testimonial wall](https://uistacks.dev/components/testimonial-wall) · [Waitlist form](https://uistacks.dev/components/waitlist-form) | [`marketing/`](components/marketing) |
| **Effects** (2) | [Confetti](https://uistacks.dev/components/confetti) · [Content resolve](https://uistacks.dev/components/content-resolve) | [`effects/`](components/effects) |

## Want more? UI Stacks Pro

The free set is a slice of the full library. **UI Stacks Pro** adds 401 more components, 166 blocks and 21 full app templates (473 components and 176 blocks in all), installed with the same CLI and MCP server once you have a license key. Pro code is not in this repository. See plans at [uistacks.dev/pricing](https://uistacks.dev/pricing).

## Contributing

Bug reports and ideas are welcome in [Issues](../../issues). Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

The components in this repository are [MIT licensed](LICENSE). Pro components, blocks and templates are covered by the [UI Stacks license](https://uistacks.dev/license).

## Credits

Created by [Meya Lab Studio](https://meyalab.com) and Nazday ([@nazmijavierl](https://x.com/nazmijavierl)).
