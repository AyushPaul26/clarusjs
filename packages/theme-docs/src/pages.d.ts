// The pages themeDocs() reads, for the sidebar. Reference it from a .d.ts in your project:
// /// <reference types="@clarusjs/theme-docs/pages.d.ts" />
declare module 'virtual:theme-docs/pages' {
  const pages: import('./nav.ts').PageInfo[]
  export default pages
}

// Versioned docs: the version menu's data (themeDocs({ versions })), for the theme config's `versions`.
declare module 'virtual:theme-docs/versions' {
  const versions: import('./nav.ts').Versions | null
  export default versions
}
