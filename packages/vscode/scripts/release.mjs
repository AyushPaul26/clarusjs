// Package the extension and publish that one .vsix wherever a token is set: VSCE_PAT (the Marketplace), OVSX_PAT
// (Open VSX: VSCodium, Cursor). Without a token: the .vsix's path and how to upload it by hand. The same command locally
// and in CI (.github/workflows/vscode.yml); RELEASE.md, "VS Code extension".
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('..', import.meta.url))
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const vsix = `clarusjs-vscode-${version}.vsix`
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', cwd: dir })

// What it bundles first (the compiler, the language server), from this checkout: a stale build would ship old code.
run('pnpm', ['--filter', 'clarusjs-vscode^...', 'build'])
run('pnpm', ['run', 'package'])

const published = []
if (process.env.VSCE_PAT) { // vsce reads the token from VSCE_PAT
  run('pnpm', ['exec', 'vsce', 'publish', '--packagePath', vsix])
  published.push('the Marketplace')
}
if (process.env.OVSX_PAT) {
  run('npx', ['--yes', 'ovsx@1.3.0', 'publish', vsix, '-p', process.env.OVSX_PAT])
  published.push('Open VSX')
}
console.log(`\n${dir}${vsix}`)
if (published.length) console.log(`Published ${version} to ${published.join(' and ')}.`)
else console.log(`No VSCE_PAT or OVSX_PAT: not published. Try it (code --install-extension ${vsix}), then upload it at
marketplace.visualstudio.com/manage/publishers/forinda (clarusjs-vscode → ⋯ → Update), and to Open VSX with
npx ovsx publish ${vsix} -p <token>.`)
