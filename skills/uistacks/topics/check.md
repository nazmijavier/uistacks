# Checks before you hand back

Run these on the files you changed, fix what fails, then report. If the project has a typecheck or lint script, run it
too.

## Code

- [ ] Every UI Stacks prop you used exists on that component (checked against `get_component` or its `/md` page).
- [ ] Every callback does something real: no `console.log`, no empty `() => {}`, no toast standing in for the action.
- [ ] Sample data is gone, or clearly marked as sample data the user asked for.
- [ ] Installed files are where the CLI put them (`components/ui/`, `components/`); imports use `@/components/ui/...`.
- [ ] Every UI Stacks item came from an install, not rebuilt by hand (Pro included). No license key in any file, log or
      message.

## Look

- [ ] Only tokens: no hex colours, no Tailwind palette classes (`gray-*`, `slate-*`, `blue-*`...).
- [ ] Right in Light and in Dark (`.dark` on `<html>`).
- [ ] Meaningful lines still show in the Studio look (they use `--track` or a `color-mix` of `--fg`, not `--border`).
- [ ] Nothing clipped: shadows, focus outlines and menus are not cut by `overflow-hidden`.
- [ ] Fits at 375 px wide without sideways scroll; important text is not cut off.
- [ ] Spacing follows `topics/screens.md`; no empty stretched panels.

## States and access

- [ ] Loading, empty and error states exist where data can be slow, missing or fail.
- [ ] Every control works with the keyboard and shows a visible focus state when reached with Tab (`focus-visible`).
- [ ] Icon-only buttons and inputs have a label (`aria-label` or a visible label).
- [ ] With reduced motion on, nothing moves that doesn't need to and nothing is hidden.

## Report

Hand back in a few lines: what you built, which UI Stacks items it uses, how to see it, and anything left open (a
missing API, a Pro item that needs the key, a state you couldn't test).
