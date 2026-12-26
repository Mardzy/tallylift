<!-- Keep the attribution lines your tool adds at the top. Delete sections that don't apply. -->

Closes #

## What and why

## Checklist

- [ ] Only files in the issue's Scope changed
- [ ] Change file added (`pnpm run change`; type `none` if users see nothing), or only tests or screenshots changed
- [ ] New code is in `src/app`, `src/ui`, `src/shared` or `src/features` and follows the [Code rules](../blob/main/AGENTS.md#code-rules): no inline styles, tokens only, text from `strings.ts`, state hook / context / presentational, small files
- [ ] No `eslint-disable` without a reason in the same comment
- [ ] Logic has tests next to it (pure functions and hooks)
- [ ] Story added or updated for every new or changed `src/ui` component (with `autodocs` and TSDoc), or no `src/ui` change
- [ ] Files this replaces are deleted
- [ ] Checks pass locally: `pnpm lint && pnpm format:check && pnpm check && pnpm build`, plus `pnpm e2e --grep @<tag>`

## Screenshots (UI changes)

Phone size, before and after, plus a side-by-side, committed under `docs/screenshots/<change>/`. Visual baselines change
only through the `update screenshots` workflow.

| Before | After |
| --- | --- |
|  |  |
