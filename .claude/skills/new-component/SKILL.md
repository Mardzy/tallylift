---
name: new-component
description: Scaffold a new TallyLift component, screen or feature in the Fluent v9 shape (state hook, context, container, presentational components, styles, strings, tests). Use whenever adding a component or screen under src/.
---

# New component

Pick the kind, then create exactly these files. Read `docs/conventions.md` for the reasons and full examples, and copy
from `src/features/first-run/` once it exists.

## A `ui/` component (generic, used by two or more features)

`src/ui/<Name>/`:

| File | Holds |
| --- | --- |
| `<Name>.tsx` | The component: props in, JSX out. `ref` is a normal prop (React 19). Joins classes with `mergeClasses(classes.root, props.className)`, the caller's `className` last |
| `<Name>.types.ts` | `<Name>Props`. All text arrives as props: `ui/` has no strings of its own |
| `use<Name>Styles.styles.ts` | `<name>ClassNames = { root: 'tl-<Name>' }`, `makeResetStyles` for the base, `makeStyles` for variants, tokens only, `@media (forced-colors: active)` where colour carries meaning |
| `use<Name>.ts` | Only if it has state |
| `<Name>.test.tsx` | Renders it and checks behaviour and accessible names |
| `<Name>.stories.tsx` | The story file (rule 10): `title: 'ui/<Name>'`, `tags: ['autodocs']`, TSDoc on the component and on each story, one story per appearance and state. Use `src/ui/Button/Button.stories.tsx` as the shape |
| `index.ts` | `export * from './<Name>'` and its types |

Run `pnpm storybook` and look at the story in light, dark and left-handed. `test/stories-coverage.test.ts` fails if the story or its `autodocs` tag is missing. Changing an existing `src/ui` component means updating its story too.

## A feature screen (`src/features/<feature>/<screen>/`)

| File | Holds |
| --- | --- |
| `use<Screen>State.ts` | All state and effects: TanStack queries and mutations, `useReducer` over pure functions. The only file with `await`, store calls and `try`/`catch` |
| `use<Screen>State.test.ts(x)` | Tests with `renderHook` against the in-memory store |
| `use<Screen>ContextValues.ts` | Picks and memoizes what the presentational components need |
| `<screen>Context.ts` | `createContext(undefined)` from `@fluentui/react-context-selector`; exports `<Screen>Provider` and `use<Screen>Context(selector)`, which throws outside the provider. Never the context object |
| `<Screen>Container.tsx` | Calls the two hooks and renders `<Screen>Provider` around `<Screen />`. No other markup |
| `<Screen>.tsx` and parts | Presentational: render from props and `use<Screen>Context(s => s.x)`. One component per file, under ~150 lines |
| `use<Part>Styles.styles.ts` | One per component that needs styles |
| `<logic>.ts` and `<logic>.test.ts` | Pure functions (calculations, validation, building what to save) |

Text goes in the feature's `src/features/<feature>/strings.ts`:

```ts
export const strings = {
  title: 'Build my split',
  moveUp: ({ name }: { name: string }) => `Move ${name} up`,
};
```

Routes go in `src/features/<feature>/routes.tsx`. A feature never imports another feature; something two features
need moves to `src/shared/` (domain) or `src/ui/` (generic).

## Check

Run the `lint-check` skill. The edit hook already lints each file as you write it.
