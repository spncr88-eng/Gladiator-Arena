import { readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'

const FILE = resolve('src/app/scene/modelFrontYaw.ts')

/** Dev-only lock: write the lineup yaws into the model front table. */
export function createModelFrontHandler() {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = req.url?.split('?', 1)[0] ?? ''
    if (path !== '/__model-front') return next()
    if (req.method !== 'POST') {
      res.statusCode = 405
      res.end()
      return
    }
    let body = ''
    req.on('data', (chunk: Buffer | string) => {
      body += chunk
      if (body.length > 8000) req.destroy()
    })
    req.on('end', () => {
      void (async () => {
        try {
          const { parseModelFrontYaw, replaceModelFrontSource } = await import('../../src/app/scene/modelFrontYaw.ts')
          const yaw = parseModelFrontYaw(JSON.parse(body))
          if (!yaw) throw new Error('incomplete')
          const source = readFileSync(FILE, 'utf8')
          writeFileSync(FILE, replaceModelFrontSource(source, yaw))
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ ok: true }))
        } catch (error) {
          res.statusCode = 400
          res.end(error instanceof Error ? error.message : 'bad front yaw')
        }
      })()
    })
  }
}
