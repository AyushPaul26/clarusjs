---
'@clarusjs/theme-docs': minor
---

A lesson picks its own layout with frontmatter `lessonLayout:`, over the site's `learn.layout`. Two new layouts: `'split-reverse'` (code on the left from 1024px) and `'stacked-reverse'` (code under the step's heading, above its text). A site layout that wraps the theme's `lesson.tscl` forwards `frontmatter` (`[frontmatter]="props.frontmatter"`).
