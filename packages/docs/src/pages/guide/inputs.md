---
title: "Inputs"
group: "Templates"
order: 2
description: "Typed inputs with @input, defaults, types imported with @import type, and local types with @type and @interface."
---

# Inputs

<p class="lead"><code>@input</code> declares what a component receives, with a TypeScript type and an optional default.</p>

```tscl
@import type { User } from '../domain/user'
@input user: User
@input size: 'sm' | 'lg' = 'sm'

<p class="{{ size }}">{{ user.name }}</p>
```

An input's type and default can span lines while a bracket is open, and function types keep their `=>`:

```tscl
@input options: {
  size: 'sm' | 'lg'
  label?: string
} = { size: 'sm' }
@input onPick: (id: string) => void
@input format: (n: number) => string = (n) => n.toFixed(2)
```

An input with a default is optional. `@import type` brings in types for inputs; it is erased from the compiled output. `clarusjs check` verifies every use of a component, in `.tscl` and Markdown pages, against its inputs.

## In the script: props, model and events {since=0.20.0}

In a `<script lang="ts">`, a component can declare what it receives, what it writes back and what it sends with three factories, one concern each, instead of `@input`, `@model` and `@event`:

```tscl
<script lang="ts">
  interface Props {
    /** The person's name, as shown on the card. */
    name: string
    /** Age in years. */
    age?: number
  }
  const props = props<Props>(() => ({ age: 0 }))
  /** Whether the details show. */
  let open = model<boolean>(() => false)
  const emit = events<{ pick: string; close: void }>()
</script>
<button (click)="open = !open; emit('pick', props.name)">{{ props.name }} ({{ props.age }})</button>
```

- **`props<T>(defaults?)`:** one input per member of `T`, with its type and JSDoc. The defaults are a function returning them, and only optional members take one (a default for a required prop, or for one that doesn't exist, is an error). Read them as `props.name`; that stays up to date when the parent passes new values.
- **Or by name:** `const { name, size = 'sm' } = props<Props>()` declares the same inputs and reads them as `name` and `size`. They stay up to date too: the compiler binds the names, as it does an `@input`'s. A default in the pattern counts like one from the callback (not both for one prop); each name is the prop's own (no renaming, no `...rest`).
- **`model<T>(default?)`:** a two-way input, named like the variable (`let open` is the model `open`, bound by a parent with `[(open)]`). Assigning to it updates the parent.
- **`events<T>()`:** one event per member, `name: Type`, sent with `emit('name', value)`. The variable is `emit`.

The compiler reads `T`'s members, so it is written inline or declared in the script as an interface or object type. An imported type is an error that says so. Each factory is the same declaration its directive makes, so both forms behave the same; `@input`, `@model` and `@event` keep working.

## Documenting inputs {since=0.20.0}

A `/** … */` comment on the line before an `@input` (or `@model`, `@context`, `@type`, `@interface`) documents it, as JSDoc does in TypeScript. Editors show it on hover and in completion, inside the component and wherever it's used, so the people using a component see what a prop is for, not only its type:

```tscl
/** The person's name, as shown on the card. */
@input name: string
/**
 * Age in years.
 * @default 0
 */
@input age: number = 0
```

The comment is for editors and `clarusjs check`; it never reaches the page. A `/** … */` with markup after it, rather than a directive, is page text as before.

## Types in the file

A type only this component's inputs need can live in the file, with `@type` and `@interface`, as in TypeScript:

```tscl
@interface User<Role = string> {
  name: string
  role: Role
}
@type Size = 'sm' | 'lg'
@type Flags<K extends string> = { [P in K]: boolean }
@input user: User<'admin' | 'guest'>
@input size: Size = 'sm'
```

Any TypeScript type works: unions, generics, mapped and conditional types, `infer`. A declaration continues onto the next lines while a bracket is open. Both are erased from the compiled output and checked by `clarusjs check`, with errors at their line.

They are local to the file. Other files see them only through the component's inputs, so they never leak into anyone else's names. A type several files share belongs in a `.ts` file, brought in with `@import type`.
