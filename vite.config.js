import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
export default defineConfig({base:"./",plugins:[react(),{name:'free-route',closeBundle(){fs.mkdirSync('dist/free',{recursive:true});fs.writeFileSync('dist/free/index.html',fs.readFileSync('dist/index.html','utf8').replace('<head>','<head><base href="../">'))}}],resolve:{alias:{'@':fileURLToPath(new URL('.',import.meta.url))}}})
