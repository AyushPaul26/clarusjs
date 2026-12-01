// #659: paths that start with the base itself (base /about/, route /about) can't be told from links under the base.
import { expect, test } from 'vitest'
import { baseClashes } from '../../src/vite/base-clash.ts'

test('routes and public files that start with the base are named; others, and a base of /, are not', () => {
  expect(baseClashes('/about/', ['/', '/about', '/about/team', '/aboutus'], [])).toEqual([
    'route /about starts with the base /about/',
    'route /about/team starts with the base /about/',
  ])
  expect(baseClashes('/docs/', [], ['/docs/logo.png', '/favicon.svg'])).toEqual(['public file /docs/logo.png starts with the base /docs/'])
  expect(baseClashes('/', ['/about'], ['/about/x.png'])).toEqual([])
  expect(baseClashes('https://cdn.example.com/', ['/about'], [])).toEqual([]) // a CDN base: page links stay at the root
})

test('a route whose first segment is a parameter may start with the base, for one of its values', () => {
  expect(baseClashes('/en/', ['/[lang]/guide', '/[...rest]', '/blog/[slug]'], [])).toEqual([
    'route /[lang]/guide starts with the base /en/ when lang is "en"',
    'route /[...rest] starts with the base /en/ when rest starts with "en"',
  ])
})

test('a base of several segments is matched whole', () => {
  expect(baseClashes('/a/b/', ['/a', '/a/b', '/a/b/c', '/a/bc'], [])).toEqual([
    'route /a/b starts with the base /a/b/',
    'route /a/b/c starts with the base /a/b/',
  ])
})

test('a redirect\'s old path is named as a redirect, not a route', () => {
  expect(baseClashes('/docs/', ['/guide'], [], ['/docs/old', '/old'])).toEqual(['redirect from /docs/old starts with the base /docs/'])
})

test('review: parameters anywhere across a base of several segments, matched segment by segment', () => {
  expect(baseClashes('/en/guide/', ['/[lang]/[section]', '/en/[section]', '/[lang]/guide/x', '/en/other', '/[lang]', '/[...rest]'], [])).toEqual([
    'route /[lang]/[section] starts with the base /en/guide/ when lang is "en" and section is "guide"',
    'route /en/[section] starts with the base /en/guide/ when section is "guide"',
    'route /[lang]/guide/x starts with the base /en/guide/ when lang is "en"',
    'route /[...rest] starts with the base /en/guide/ when rest starts with "en/guide"',
  ])
})
