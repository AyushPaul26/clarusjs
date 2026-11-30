---
title: "Context"
group: "Templates"
order: 8
description: "A component provides values with provide(); components inside it read them with @context, without props on every one."
---

# Context

<p class="lead">A component can hand values to every component rendered inside it, at any depth, without the page passing props to each one. Tabs, menus and radio groups use it so their parts know the selection.</p>

```tscl
{{-- components/tabs.tscl --}}
@input value: string
<script>
  provide('tabs', { value })
</script>
<div class="tabs"><slot /></div>

{{-- components/tab-panel.tscl --}}
@context tabs: { value: string }
@input value: string
<section [hidden]="value !== tabs.value"><slot /></section>

{{-- a page --}}
<tabs value="npm">
  <tab-panel value="npm">npm i clarusjs</tab-panel>
  <tab-panel value="pnpm">pnpm add clarusjs</tab-panel>
</tabs>
```

The server renders the panels with `hidden` already right: context is there while the page renders, not only once JavaScript runs.

## Providing

- **`provide('key', value)`** in a component's `<script>`. The key is a string; a later `provide` with the same key replaces the earlier one.
- **Nearest wins.** Inside a nested provider with the same key, its value is used; after it, the outer one is back.
- **The value is read when a child renders.** In an island, children it renders again in the browser see the current value, as with props.

## Reading

- **`@context name: Type`** declares `name` for the template, typed for `clarusjs check`.
- **`@context name: Type = fallback`** uses the fallback outside any provider. Without one, rendering outside a provider is an error that names the component and the key.
- **Content passed through other components** still sees the context where it lands: a wrapper that places your content inside `<tabs>` hands it the tabs' context.

## In islands {since=0.20.0}

- An island can provide (Tabs does), and read: it gets the value it was rendered with, sent with its props. That's a snapshot: if a providing island changes the value later in the browser, a reading island keeps the one it started with. So a value an island reads must be one the page can carry (no functions).

::: warning A context an island reads is in the page
The value an island reads is written into the page's HTML, like its props, so anyone can read it in the page source. Provide only what may be public where an island might read it: not a session, a whole user record or secrets from a `<script server>`. Provide the fields the page needs (`{ name: user.name }`), or give islands those values as props.
:::
- A component without a script that an island re-renders in the browser (inside its `@if` or `@for`) sees what the island provides and the context the island itself reads.

## In the script: context() {since=0.20.0}

In a `<script lang="ts">`, `context()` reads a context like `@context`, as a factory beside `props()`, `model()` and `events()`:

```ts
const tabs = context<{ value: string }>(() => ({ value: '' })) // the context named "tabs"; the callback is the fallback
```

Without a fallback, reading a context no component around provides is an error that names it.

## Typed keys {since=0.20.0}

A string key lets the provider and the reader disagree about the value's type. A typed key, from `contextKey()`, gives both one name and one type. Export it from a `.ts` module:

```ts [src/context.ts]
import { contextKey } from 'clarusjs/runtime'
export const themeKey = contextKey<'light' | 'dark'>('theme')
```

```tscl
<script lang="ts">
  import { themeKey } from '../context.ts'
  provide(themeKey, 'dark')              // a value of another type is a type error
</script>
```

```tscl
<script lang="ts">
  import { themeKey } from '../context.ts'
  const theme = context(themeKey, () => 'light')   // typed 'light' | 'dark'
</script>
```

Context is passed with each render, never stored globally, so it works the same for pages that wait on data and on any server runtime.
