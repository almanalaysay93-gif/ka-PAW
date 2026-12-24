import {build} from 'esbuild'
await build({entryPoints:['mascot.js'],bundle:true,minify:true,loader:{'.glb':'binary'},outfile:'../site/mascot.js'})
