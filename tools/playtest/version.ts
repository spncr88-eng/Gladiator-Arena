import { execFileSync } from 'node:child_process'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
}

/** GET /api/version — tip SHA the deploy host is serving (for live-host / Spencer checks). */
export function createVersionHandler() {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    let url: URL
    try {
      url = new URL(req.url ?? '/', 'http://localhost')
    } catch {
      return next()
    }
    if (url.pathname !== '/api/version') return next()
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ error: 'Method not allowed' }))
      return
    }
    try {
      const sha = git(['rev-parse', 'HEAD'])
      const shortSha = git(['rev-parse', '--short', 'HEAD'])
      const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'])
      const subject = git(['log', '-1', '--pretty=%s'])
      const payload = JSON.stringify({
        branch,
        sha,
        shortSha,
        subject,
        tip: 'playtest/live',
      })
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      if (req.method !== 'HEAD') res.end(payload)
      else res.end()
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ error: 'Unable to read git tip' }))
    }
  }
}
