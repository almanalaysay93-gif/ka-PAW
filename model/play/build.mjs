// node build.mjs  (uses the packages already installed in model/)
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const here = fileURLToPath(new URL('.', import.meta.url)), mods = here + '../node_modules'
const { build } = createRequire(mods + '/x.js')('esbuild')
await build({ entryPoints: [here + 'mascot.js'], bundle: true, minify: true, nodePaths: [mods], legalComments: 'inline', outfile: here + '../../site/mascot.js' })
