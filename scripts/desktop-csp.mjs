// Prints the nginx variables of the desktop page's Content-Security-Policy
// (nginx.conf, location /unkernel-desktop/): from the built page, the hashes
// of its inline scripts and event handlers (the failure card's Reload button
// has onclick="location.reload()"); from the build's settings, the origins of
// its machine's files (image, layers, their init, the layers of templates,
// Debian mirror) when they are not the front's own. A build without
// public/unkernel-desktop/ has no hash.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'

const page = 'dist/unkernel-desktop/index.html'
const html = existsSync(page) ? readFileSync(page, 'utf8') : ''
const hash = (js) => `'sha256-${createHash('sha256').update(js).digest('base64')}'`
const scripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(([, js]) => hash(js))
const handlers = [...new Set([...html.matchAll(/\son[a-z]+="([^"]*)"/g)].map(([, js]) => hash(js)))]
// 'unsafe-hashes' lets only the listed handlers run, not any inline handler.
const sources = [...scripts, ...(handlers.length ? ["'unsafe-hashes'", ...handlers] : [])]

const env = process.env
const urls = [
  env.VITE_LOCAL_MACHINE_DISTRO_URL, env.VITE_LABINUX_LAYER_INIT_URL, env.LABINUX_TEMPLATE_LAYERS_URL, env.VITE_LOCAL_MACHINE_MIRROR_URL,
  ...Object.values(JSON.parse(env.VITE_LABINUX_LAYERS || '{}')).map(layer => layer.url)
]
const origins = [...new Set(urls.filter(url => /^https?:\/\//.test(url)).map(url => new URL(url).origin))]

console.log(`set $desktop_script_hashes "${sources.join(' ')}";`)
console.log(`set $desktop_machine_origins "${origins.join(' ')}";`)
