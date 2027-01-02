---
name: uistacks
description: Build React + Tailwind screens with UI Stacks (uistacks.dev), an open source library of animated components. Use when the user asks for UI such as AI chat, agent runs, dashboards, charts, forms, checkout, pricing or settings, gives a screenshot, mockup or sketch of a screen to build, or mentions UI Stacks or @uistacks.
---

# UI Stacks

UI Stacks is an open source library of animated React 19.2+ components for Tailwind CSS v4 and Motion, MIT licensed.
This skill covers the components in this repository; they install from the `@uistacks` registry.

This file is the core. The `topics/` folder next to it holds detail you read only when the task needs it (list at the
end). Over the UI Stacks MCP server, `get_skill` returns this file and `get_skill` with a `topic` returns one topic.

## How to build a screen

Work through these six steps for every UI request, in order. Did the user give you a picture of a screen? Read
`topics/screenshot.md` first; it replaces steps 1 and 2.

1. **Sketch.** Before any code, write a short plan in your reply: the regions of the screen from top to bottom, which
   UI Stacks item fills each one, the states it needs (empty, loading, error, done) and what moves. Five lines or so.
   Then build that plan.
2. **Find.** Search before writing markup: `npx shadcn@latest search @uistacks -q "<words>"` with the user's words
   ("date", "approval card"), or `search_components` on the UI Stacks MCP server. Every component with its live page is
   in the README: https://raw.githubusercontent.com/uistacksdev/uistacks/main/README.md. Something that isn't on that
   list isn't part of the open source library: take the closest component that is.
3. **Install.** Use the exact command from `install_command` or the item's page. Add the registry first (below).
   One command brings the component with everything it uses.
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
| A single control or card (number input, approval card, chart) | Install the component |
| A whole screen or section (a dashboard, settings, a checkout) | Compose it from UI Stacks components, then write the rest with the tokens |
| Search returns nothing close | Say so, build it with the tokens, and don't force the nearest match |
| Plain layout (a page grid, a stack of cards) | Write it yourself with the tokens; no component needed |

## The registry

Add the registry to `components.json` (run `npx shadcn@latest init` first if the file doesn't exist), or
`@uistacks/...` answers "Unknown registry":

```json
"registries": {
  "@uistacks": "https://uistacks.dev/r/{name}.json"
}
```

- Install: `npx shadcn add @uistacks/<name>`. Without the entry in `components.json`, straight from GitHub:
  `npx shadcn@latest add uistacksdev/uistacks/<name>`.
- Every component lands in `components/uistacks/<name>.tsx` (inside `src` or `app` when the project
  keeps its code there). They import each other from `@/components/uistacks/<name>`, so keep that folder where it is.
- Project already on shadcn/ui? Some names are the same (`button`, `input`, `tabs`). The user's own files in
  `components/ui` stay as they are: don't add `--path` or `--overwrite`, and don't point UI Stacks imports at
  `components/ui`.
- A project set up earlier may have UI Stacks files in `components/ui`. They keep working, so leave them there.
- "The file … already exists. Would you like to overwrite?" means the user changed that UI Stacks file. Without a
  terminal the CLI stops there and still exits 0, so check that every file arrived. To keep the user's version and add
  the rest, run the same command with a no in front: `yes n | npx shadcn add @uistacks/<name>`.

## Install, then change

- Start from the installed file. Don't rebuild a component by hand from its page, preview or description: the keyboard
  use, the states and the motion get lost. If an install fails, say so and show the error.
- The files are the user's own after that. They are MIT licensed: change them, ship them and share them, with the
  license notice.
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
