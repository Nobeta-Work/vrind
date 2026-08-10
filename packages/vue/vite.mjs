import { createReadStream, cpSync, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const bundledAssets = fileURLToPath(new URL('./dist/assets/dist/', import.meta.url))

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
}

const normalizeBase = (base) => {
  if (!base || base === './') return '/'
  const withLeadingSlash = base.startsWith('/') ? base : `/${base}`
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`
}

const safeAssetPath = (root, requestPath) => {
  let decodedPath
  try {
    decodedPath = decodeURIComponent(requestPath)
  } catch {
    return null
  }

  const candidate = resolve(root, decodedPath)
  const normalizedRoot = resolve(root)
  if (candidate !== normalizedRoot && !candidate.startsWith(`${normalizedRoot}${sep}`)) {
    return null
  }
  return candidate
}

/**
 * Serves Vrind's curated local runtime assets in development and copies them
 * to `<vite base>/dist` for production builds.
 */
export function vrindAssets() {
  let config

  return {
    name: 'vrind-assets',
    enforce: 'pre',
    configResolved(resolvedConfig) {
      config = resolvedConfig
    },
    configureServer(server) {
      const prefix = `${normalizeBase(config.base)}dist/`

      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? '/', 'http://vrind.local').pathname
        if (!pathname.startsWith(prefix)) {
          next()
          return
        }

        const file = safeAssetPath(bundledAssets, pathname.slice(prefix.length))
        if (!file || !existsSync(file) || !statSync(file).isFile()) {
          next()
          return
        }

        response.statusCode = 200
        response.setHeader('Content-Type', contentTypes[extname(file)] ?? 'application/octet-stream')
        response.setHeader('Cache-Control', 'no-cache')
        createReadStream(file).pipe(response)
      })
    },
    closeBundle() {
      if (!config || config.command !== 'build') return

      const target = resolve(config.root, config.build.outDir, 'dist')
      cpSync(bundledAssets, target, { recursive: true })
    },
  }
}

export default vrindAssets
