---
name: lint-check
description: Run TallyLift's lint, format and type checks, read the errors and fix them the way the Code rules intend. Use before committing, or when CI's lint job fails.
---

# Lint check

1. Run the checks CI's `lint`, `typecheck` and `unit` jobs run:

   ```sh
   pnpm lint            # ESLint (eslint.config.js)
   pnpm format:check    # Prettier
   pnpm typecheck
   pnpm test
   ```

   One file: `pnpm exec eslint <file>`. Formatting is fixed with `pnpm format`.

2. Fix each error at its cause. The common ones in new code (`src/app`, `src/ui`, `src/shared`, `src/features`):

   | Error | Fix |
   | --- | --- |
   | `react/forbid-dom-props` / `forbid-component-props` on `style` | Move it to `use<Name>Styles.styles.ts` with `makeStyles` and tokens. Modes such as left-handed are a class joined with `mergeClasses`. A continuous value (a bar's height) is a CSS custom property set in `style`, with an `eslint-disable-next-line` that says why |
   | `react/jsx-no-literals`, or the "UI text comes from the feature's strings.ts" message | Add the text to the feature's `strings.ts` and use it. Text with values is a function taking named params |
   | "Use a Fluent token" in a `.styles.ts` file | Run the `token-lookup` skill |
   | `max-lines-per-function` | Split the component: the inner part becomes its own component, logic moves to a hook or a pure function |
   | `no-restricted-imports` | Imports point down: `features` → `shared` → `ui` → Fluent. Move shared code down, never import up or across features |
   | `@fluentui/ban-context-export`, `no-context-default-value` | Export only the provider and `use<Feature>Context`; create the context with `undefined` |
   | `react/jsx-no-bind` | Use `React.useCallback` or `useEventCallback` from `@fluentui/react-components` |

3. Never switch a rule off to get green. An `eslint-disable` needs a reason in the same comment, and reviewers check it.
