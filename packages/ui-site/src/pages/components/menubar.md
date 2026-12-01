---
title: "Menubar"
group: "Menu"
order: 24
description: "A row of menus (File, Edit, View): the arrow keys and the pointer move from one open menu to the next."
---

# Menubar

<p class="lead">A row of menus (File, Edit, View): the arrow keys and the pointer move from one open menu to the next.</p>

<menubarDemo />

## Usage

The parts come from `@clarusjs/ui-primitives`; the look is `menubar.css`, imported once. `<menubar>` holds [menus](/components/menu), each with its trigger, list and items, and follows WAI-ARIA's menubar pattern:

- **Its triggers are one Tab stop.** ← and → move between them, ↓ opens the focused one (Enter and Space too).
- **Inside an open menu,** ← and → close it and open the next one; while one is open, hovering another trigger opens that one instead.
- **Each menu keeps its own** keys, typeahead and `(select)`; Escape or a click outside closes it.
- **Give each trigger `role="menuitem"`**: it lands on the trigger's button, as a menubar's items are menu items.

<<< ../../registry/menubar-demo.tscl

## API

<componentApi name="menubar" />

## Source

Copy it into `src/components/ui/` as `menubar.css`. It's the same as `@clarusjs/ui`'s rules for these parts, so using both looks the same. Or the Tailwind version (switch below): the same look in Tailwind utilities, `menubar.tw.css`, imported where Tailwind runs.

<sourceFlavor name="menubar">

<<< ../../registry/menubar.css

<<< ../../registry/menubar.tw.css

</sourceFlavor>

## Styling

- **On the parts:** `class`, `style`, `id`, `aria-*` and `data-*` written on a part's tag (from `@clarusjs/ui-primitives`) land on its root element, merged with its own.
- **Selectors:** `data-part` names `menubar`, and the menu and button rules it shares: `menu`, `menu-list`, `menu-item`, `trigger`, `close`.
- **Your rules win:** every rule here has zero specificity (`:where()`) and sits in `@layer components`, so your own CSS and Tailwind utilities override it.

## Needs

<needs name="menubar" />
