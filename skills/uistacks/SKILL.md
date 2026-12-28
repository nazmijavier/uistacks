---
name: uistacks
description: Build React + Tailwind screens with UI Stacks (uistacks.dev) animated components, blocks and templates. Use when the user asks for UI such as AI chat, agent runs, dashboards, charts, forms, checkout, pricing or settings, gives a screenshot, mockup or sketch of a screen to build, or mentions UI Stacks, @uistacks or @uistacks-pro.
---

# UI Stacks

UI Stacks is a library of animated React 19.2+ components for Tailwind CSS v4 and Motion: 740+ components, plus blocks
(page sections) and templates (full app screens). Free components are MIT; Pro items need a license key.

This file is the core. The `topics/` folder next to it holds detail you read only when the task needs it (list at the
end). Over the UI Stacks MCP server, `get_skill` returns this file and `get_skill` with a `topic` returns one topic.

## How to build a screen

Work through these six steps for every UI request, in order. Did the user give you a picture of a screen? Read
`topics/screenshot.md` first; it replaces steps 1 and 2.

1. **Sketch.** Before any code, write a short plan in your reply: the regions of the screen from top to bottom, which
   UI Stacks item fills each one, the states it needs (empty, loading, error, done) and what moves. Five lines or so.
   Then build that plan.
2. **Find.** Search before writing markup. With the UI Stacks MCP server: `search_components` with the user's words
   ("billing page", "chat composer"); it covers every component, block and template. Without it, read
   https://uistacks.dev/llms.txt, which lists them all, Pro included, or run
   `npx shadcn@latest search @uistacks @uistacks-pro -q "<words>"` (Pro needs the license key; without one, leave
   `@uistacks-pro` out). Look at blocks and templates too: a whole section often exists already.
3. **Install.** Use the exact command from `install_command` or the item's page. Add the registries first (below).
   One command brings a whole block or template, with every component it uses.
4. **Read the real props.** Before you use a component, call `get_component` with `code: false`; without the MCP server,
   read `https://uistacks.dev/components/<name>/md`. Start from `usage` (the import and the props it can't do without),
   look up a prop's shape in `types`, check `whenNotToUse` before you settle on it, and wire every state in `states`.
   This is written from the code, so don't open the installed file to learn the props: it is many times as long. Open it
   when something doesn't behave as described, or to change how the component looks. Use only props that exist. If
   something you need is missing, wrap the component or tell the user; don't guess a prop name.
5. **Wire it.** Replace the sample data with the app's real data and connect every callback to a real action (an API
   call, a route, state). Keep the component's structure, spacing and tokens; change what it shows, not how it looks.
   Where there is no real data yet, write sample data in everyday words: "Office supplies", "Dental clinic". No made-up
   company names of the "Acme" or "Northwind" kind.
6. **Check.** Before you say you're done, run the page checker and the list in `topics/check.md` on what you changed
   and fix what fails. Then report in a few lines: what you added, which UI Stacks items, what is still open.

## UI Stacks or your own markup?

| The request | Do this |
| --- | --- |
| A screen or section the catalogue has (chat, agent run, dashboard, pricing, settings, checkout) | Install the template or block and wire it |
| A single control or card (date picker, approval card, chart) | Install the component |
| Something the catalogue doesn't have | Compose it from UI Stacks components, then write the rest with the tokens |
| Search returns nothing close | Say so, build it with the tokens, and don't force the nearest match |
| Plain layout (a page grid, a stack of cards) | Write it yourself with the tokens; no component needed |

## Registries and the license key

Add both registries to `components.json` (run `npx shadcn@latest init` first if the file doesn't exist), or
`@uistacks/...` answers "Unknown registry":

```json
"registries": {
  "@uistacks": "https://uistacks.dev/r/{name}.json",
  "@uistacks-pro": {
    "url": "https://uistacks.dev/r/pro/{name}.json",
    "headers": { "Authorization": "Bearer ${UISTACKS_LICENSE_KEY}" }
  }
}
```

- Free: `npx shadcn add @uistacks/<name>` (or `npx shadcn add https://uistacks.dev/r/<name>.json`).
- Pro: `npx shadcn add @uistacks-pro/<name>`. The CLI reads the key from `UISTACKS_LICENSE_KEY` (in `.env.local` or the
  shell). To find out whether it is set, run the command: a missing key is named, a 401 means it is wrong. Then tell the
  user to set it (https://uistacks.dev/docs/ai).
- Over the MCP server, Pro code comes back only when the connection itself sends the key (an
  `Authorization: Bearer` header, or `?key=` on the server URL). Without it `get_component` returns the props and a note
  instead of code: tell the user how to add the key (https://uistacks.dev/docs/ai) rather than rebuilding the item.
- The key is a secret. Never ask the user to paste it into the chat, never look it up or print it, never write it
  into a file that is committed.
- Every component, block and template lands in `components/uistacks/<name>.tsx` (inside `src` or `app` when the project
  keeps its code there). They import each other from `@/components/uistacks/<name>`, so keep that folder where it is.
- Project already on shadcn/ui? Some names are the same (`button`, `input`, `tabs`). The user's own files in
  `components/ui` stay as they are: don't add `--path` or `--overwrite`, and don't point UI Stacks imports at
  `components/ui`.
- A project set up earlier may have UI Stacks files in `components/ui`. They keep working, so leave them there.
- "The file … already exists. Would you like to overwrite?" means the user changed that UI Stacks file. Without a
  terminal the CLI stops there and still exits 0, so check that every file arrived. To keep the user's version and add
  the rest, run the same command with a no in front: `yes n | npx shadcn add @uistacks-pro/<name>`.

## Use UI Stacks, don't copy it

- Install UI Stacks components, blocks and templates. Never rebuild one by hand from its page, preview, screenshot,
  demo, Markdown description or props. If an item can't be installed (a Pro item without a key), say so and offer the
  free alternative or the setup step.
- Don't put UI Stacks Pro items or blocks into a UI kit, template pack, component library, theme or design system, and
  don't publish Pro code where anyone can take it (a public repository, a code-sharing site) outside a working app.
  Don't use UI Stacks to build a product that competes with it. The free components are MIT: they may be shared with
  their license notice. Details: https://uistacks.dev/license
- Matching the look in the user's own screens is fine; that is what the tokens and `topics/looks.md` are for.

## The look in one paragraph

Colours, surfaces and shadows are CSS variables (`--bg`, `--surface`, `--subtle`, `--fg`, `--fg-muted`, `--select`,
`--shadow-card` and more) with Tailwind classes such as `bg-surface` and `text-fg-muted`; use them, never raw hex or
Tailwind's default palette. Dark mode is a `.dark` class on a parent. Calm and mostly monochrome: the accent is for
selected and focused states only. Cards about radius 20, controls as full pills, Lucide icons at 20 px (16 in small
controls) with stroke 1.5, motion from `motion/react` with reduced motion respected, a visible focus state on every
control. Details: `topics/looks.md`.

## Topics

Open a topic when the work calls for it.

- `topics/looks.md`: tokens, Light and Dark, the three looks (Standard, Glass, Studio) and accents, how to retheme.
- `topics/screens.md`: composing a full screen, spacing, cards, and what to show while data loads, is missing or fails.
- `topics/screenshot.md`: from a screenshot, mockup or sketch to a working screen.
- `topics/motion.md`: what should move, springs and durations, loops, reduced motion.
- `topics/check.md`: the page checker (`scripts/check-page.mjs`) and the list to go through before you hand back.
