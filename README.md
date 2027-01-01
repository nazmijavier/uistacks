<p align="center">
  <a href="https://uistacks.dev">
    <img alt="UI Stacks for AI Agents: 700+ animated React components, blocks and templates" src="./.github/assets/share-image.jpg" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://uistacks.dev"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/components?plan=free"><b>Free components</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/blocks?plan=free"><b>Free blocks</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/docs"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="https://uistacks.dev/docs/ai"><b>Using with AI</b></a>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-18181b?style=flat-square"></a>
  <a href="#all-73-components"><img alt="73 free components" src="https://img.shields.io/badge/free%20components-73-2f6bff?style=flat-square"></a>
  <a href="https://uistacks.dev/docs/installation"><img alt="shadcn registry" src="https://img.shields.io/badge/shadcn-registry-18181b?style=flat-square"></a>
  <img alt="React 19.2+" src="https://img.shields.io/badge/React-19.2%2B-18181b?style=flat-square">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind%20CSS-4-18181b?style=flat-square">
</p>

Animated React components for the screens people build with AI: chat and agent steps, approvals, dashboards, forms and checkout. Written in TypeScript with Tailwind CSS and Motion, in Light and Dark.

**Every component in this repository is free and MIT licensed.** No account and no key. Try one in your project:

```bash
npx shadcn add https://uistacks.dev/r/approval-request
```

## What's free

- **73 components.** Approvals, inputs, buttons, charts, navigation, feedback and marketing parts, one `.tsx` file each in [`components/`](components). [MIT](LICENSE). [See them live](https://uistacks.dev/components?plan=free)
- **10 blocks.** Whole page sections: an app shell, sales numbers, profit and loss, an error budget and more. They install from the registry and are free to build with, for yourself or for clients, under the [UI Stacks license](https://uistacks.dev/license). [See them live](https://uistacks.dev/blocks?plan=free)
- **A skill and an MCP server.** Your coding agent finds and adds the right component by itself. [Set it up](#with-your-coding-agent)

## Showcase

Filmed from the live components. Press one for its demo, props and code.

<table>
<tr>
<td colspan="2" valign="top">
<a href="https://uistacks.dev/components/frosting-chatbox"><img alt="Frost UI: frosted settings cards above a frosted chatbox; the settings change, they are applied and a message is sent" src="./.github/assets/showcase/frost-ui.webp" width="100%"></a>
<br><a href="https://uistacks.dev/components/frosting-chatbox"><b>Frost UI</b></a><br>
<sub>A chatbox and twelve controls in one file, with ice at the edges. Type to melt the ice, send to scatter snowflakes.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/approval-request"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/approval-request-dark.webp">
<img alt="Approval request: an agent asks to pay three invoices, with the risk, the amount and the payees, and the request is allowed once" src="./.github/assets/showcase/approval-request.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/approval-request"><b>Approval request</b></a><br>
<sub>Stops an agent before a risky step: risk level, expiry and details, then Allow once or Deny.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/generation-progress"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/generation-progress-dark.webp">
<img alt="Generation progress: release notes are written in four steps while the text streams in, then the card folds into a finished line" src="./.github/assets/showcase/generation-progress.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/generation-progress"><b>Generation progress</b></a><br>
<sub>Shows where a long answer is: the step, the time left and the text as it arrives.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/content-resolve"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/content-resolve-dark.webp">
<img alt="Content resolve: a product card is generated again, its picture and text coming in piece by piece" src="./.github/assets/showcase/content-resolve.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/content-resolve"><b>Content resolve</b></a><br>
<sub>Generated content that comes into place piece by piece, with no jump in the layout.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/split-button"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/split-button-dark.webp">
<img alt="Split button: an email is scheduled for tomorrow morning from the menu beside Send" src="./.github/assets/showcase/split-button.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/split-button"><b>Split button</b></a><br>
<sub>The main action in one press, the others in a menu beside it.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/donut-chart"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/donut-chart-dark.webp">
<img alt="Donut chart: revenue by channel, each slice lighting up in turn with its amount and share" src="./.github/assets/showcase/donut-chart.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/donut-chart"><b>Donut chart</b></a><br>
<sub>Parts of a whole. Point at a slice or a row and both light up with the amount.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/leaderboard"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/leaderboard-dark.webp">
<img alt="Leaderboard: sales reps change places as the period goes from Week to Month to All" src="./.github/assets/showcase/leaderboard.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/leaderboard"><b>Leaderboard</b></a><br>
<sub>Ranked rows slide to their new places when the period changes.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/expanding-search"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/expanding-search-dark.webp">
<img alt="Expanding search: an icon opens into a field and the invoices narrow down as cloud is typed" src="./.github/assets/showcase/expanding-search.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/expanding-search"><b>Expanding search</b></a><br>
<sub>An icon that opens into a search field, with the list narrowing as you type.</sub>
</td>
<td width="50%" valign="top">
<a href="https://uistacks.dev/components/confetti"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/confetti-dark.webp">
<img alt="Confetti: an invoice is marked as paid and paper confetti bursts over the card" src="./.github/assets/showcase/confetti.webp" width="100%">
</picture></a>
<br><a href="https://uistacks.dev/components/confetti"><b>Confetti</b></a><br>
<sub>A burst of paper for moments that earned it, drawn on one canvas.</sub>
</td>
</tr>
</table>

## Why UI Stacks

- **Made for coding agents.** Every component page has a prompt for Claude Code, Cursor, Codex or Copilot. The registry, the MCP server and the skill do the rest.
- **Everything moves.** Entrances, state changes, reordering and counters are animated, with a calm version when the system asks for reduced motion.
- **Light, Dark and accessible.** Both themes are included. Interactive parts work from the keyboard and carry labels for screen readers.
- **Your files.** The components live in your repo, and colors, radii and shadows come from one small set of variables in [`styles/tokens.css`](styles/tokens.css).

## Install

The components need **React 19.2 or later**, **Tailwind CSS 4** and the packages imported by each file.

### Copy the file

1. Install the two packages they use:

   ```bash
   npm install motion lucide-react
   ```

   [Frost UI](components/ai-chat/frosting-chatbox.tsx) needs only `npm install meya-icons`.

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

## All 73 components

Grouped the same way as on the site. A group opens its source files, a name opens its live page.

| Source | Components |
| --- | --- |
| [**AI Chat**](components/ai-chat) (2) | [Frost UI](https://uistacks.dev/components/frosting-chatbox) · [Generation progress](https://uistacks.dev/components/generation-progress) |
| [**AI Agents**](components/ai-agents) (1) | [Approval request](https://uistacks.dev/components/approval-request) |
| [**Actions**](components/actions) (5) | [Button](https://uistacks.dev/components/button) · [Icon button](https://uistacks.dev/components/icon-button) · [Split button](https://uistacks.dev/components/split-button) · [Bell button](https://uistacks.dev/components/bell-button) · [Copy button](https://uistacks.dev/components/copy-button) |
| [**Text entry**](components/text-entry) (13) | [Input](https://uistacks.dev/components/input) · [Textarea](https://uistacks.dev/components/textarea) · [Chip input](https://uistacks.dev/components/chip-input) · [Currency input](https://uistacks.dev/components/currency-input) · [Password input](https://uistacks.dev/components/password-input) · [OTP input](https://uistacks.dev/components/otp-input) · [Inline edit](https://uistacks.dev/components/inline-edit) · [Number input](https://uistacks.dev/components/number-input) · [Search input](https://uistacks.dev/components/search-input) · [Phone input](https://uistacks.dev/components/phone-input) · [Time input](https://uistacks.dev/components/time-input) · [Copy field](https://uistacks.dev/components/copy-field) · [Expanding search](https://uistacks.dev/components/expanding-search) |
| [**Choice**](components/choice) (9) | [Checkbox](https://uistacks.dev/components/checkbox) · [Radio group](https://uistacks.dev/components/radio-group) · [Switch](https://uistacks.dev/components/switch) · [Combobox](https://uistacks.dev/components/combobox) · [Quantity stepper](https://uistacks.dev/components/quantity-stepper) · [Rating](https://uistacks.dev/components/rating) · [Filter chips](https://uistacks.dev/components/filter-chips) · [Step slider](https://uistacks.dev/components/step-slider) · [Theme toggle](https://uistacks.dev/components/theme-toggle) |
| [**Navigation**](components/navigation) (5) | [Tabs](https://uistacks.dev/components/tabs) · [Accordion](https://uistacks.dev/components/accordion) · [Pagination](https://uistacks.dev/components/pagination) · [Breadcrumbs](https://uistacks.dev/components/breadcrumbs) · [Tree view](https://uistacks.dev/components/tree-view) |
| [**Overlays**](components/overlays) (2) | [Tooltip](https://uistacks.dev/components/tooltip) · [Popover](https://uistacks.dev/components/popover) |
| [**Feedback**](components/feedback) (8) | [Badge](https://uistacks.dev/components/badge) · [Progress](https://uistacks.dev/components/progress) · [Skeleton](https://uistacks.dev/components/skeleton) · [Empty state](https://uistacks.dev/components/empty-state) · [Alert banner](https://uistacks.dev/components/alert-banner) · [Priority icon](https://uistacks.dev/components/priority-icon) · [Status icon](https://uistacks.dev/components/status-icon) · [Date chip](https://uistacks.dev/components/date-chip) |
| [**Data display**](components/data-display) (11) | [Kbd](https://uistacks.dev/components/kbd) · [Avatar](https://uistacks.dev/components/avatar) · [Stat card](https://uistacks.dev/components/stat-card) · [Code block](https://uistacks.dev/components/code-block) · [Avatar stack](https://uistacks.dev/components/avatar-stack) · [Leaderboard](https://uistacks.dev/components/leaderboard) · [Timeline](https://uistacks.dev/components/timeline) · [Sortable list](https://uistacks.dev/components/sortable-list) · [Audio player](https://uistacks.dev/components/audio-player) · [Rolling number](https://uistacks.dev/components/rolling-number) · [Brand mark](https://uistacks.dev/components/brand-mark) |
| [**Charts**](components/charts) (4) | [Grouped bar](https://uistacks.dev/components/grouped-bar) · [Compare bars](https://uistacks.dev/components/compare-bars) · [Ring stats](https://uistacks.dev/components/ring-stats) · [Donut chart](https://uistacks.dev/components/donut-chart) |
| [**Marketing**](components/marketing) (11) | [Announcement pill](https://uistacks.dev/components/announcement-pill) · [Copy-prompt box](https://uistacks.dev/components/copy-prompt-box) · [Newsletter signup](https://uistacks.dev/components/newsletter-signup) · [Changelog entry](https://uistacks.dev/components/changelog-entry) · [Metric strip](https://uistacks.dev/components/metric-strip) · [CTA banner](https://uistacks.dev/components/cta-banner) · [Feature tabs](https://uistacks.dev/components/feature-tabs) · [Stats band](https://uistacks.dev/components/stats-band) · [Sticky signup](https://uistacks.dev/components/sticky-signup) · [Testimonial wall](https://uistacks.dev/components/testimonial-wall) · [Waitlist form](https://uistacks.dev/components/waitlist-form) |
| [**Effects**](components/effects) (2) | [Confetti](https://uistacks.dev/components/confetti) · [Content resolve](https://uistacks.dev/components/content-resolve) |

## All 10 blocks

[App shell](https://uistacks.dev/blocks/app-shell) · [Approval with run history](https://uistacks.dev/blocks/approval-with-history) · [Sales KPI row](https://uistacks.dev/blocks/sales-kpi-row) · [Customer summary](https://uistacks.dev/blocks/customers-summary) · [Sales today](https://uistacks.dev/blocks/sales-today) · [Profit and loss](https://uistacks.dev/blocks/pnl-overview) · [Prompt cache](https://uistacks.dev/blocks/llm-ops-prompt-cache) · [Error budget](https://uistacks.dev/blocks/devops-error-budget) · [Build health](https://uistacks.dev/blocks/dev-tools-build-health) · [Data tests](https://uistacks.dev/blocks/data-pipelines-data-tests)

Add one with its name, like `npx shadcn add https://uistacks.dev/r/app-shell`. The components it uses come with it.

## UI Stacks Pro

This repository stays free. When you need more, [UI Stacks Pro](https://uistacks.dev/pricing) adds 678 components, 352 blocks and 59 full templates, installed with the same CLI and MCP server. Its code is not in this repository.

<p align="center">
<a href="https://uistacks.dev/pricing"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/pro-dark.webp">
<img alt="From UI Stacks Pro: several AI agents at work on one screen, with the steps they take and what each one costs" src="./.github/assets/pro-light.webp" width="100%">
</picture></a>
</p>

## Contributing

Bug reports and ideas are welcome in [Issues](../../issues). Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

The components in this repository are [MIT licensed](LICENSE). The blocks and everything in Pro are covered by the [UI Stacks license](https://uistacks.dev/license).

## Credits

Created by [Meya Lab Studio](https://meyalab.com) and Nazday ([@nazmijavierl](https://x.com/nazmijavierl)).
