// Run the project's normal Playwright tests against a built checkout without
// a network listener. Use NODE_OPTIONS=--import=./tests/built-fixture.mjs and
// FIXTURE=/absolute/build. Tests using window.lab require a development build.
import {chromium} from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'

const types={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',
 wasm:'application/wasm',webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',woff2:'font/woff2',
 woff:'font/woff',mp4:'video/mp4',pdf:'application/pdf',zip:'application/zip',txt:'text/plain'}
const launch=chromium.launch.bind(chromium)
chromium.launch=async options=>{
 if(process.env.MESA==='1'&&options?.args?.includes('--enable-unsafe-swiftshader')){
   options={...options,headless:false,args:[
     ...options.args.filter(x=>x!=='--enable-unsafe-swiftshader'),
     '--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'
   ]}
 }
 const browser=await launch(options)
 const make=browser.newPage.bind(browser)
 browser.newPage=async options=>{
   const page=await make(options)
   await page.route('http://*.test/**',async route=>{
     const {hostname,pathname}=new URL(route.request().url())
     const root=path.resolve(hostname==='before.test'?process.env.OLD_FIXTURE:process.env.FIXTURE)
     const file=path.resolve(root,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname))
     if(!file.startsWith(root+'/'))return route.abort()
     const contentType=types[path.extname(file).slice(1)]||'application/octet-stream'
     const body=await fs.readFile(file).catch(()=>null)
     return body?route.fulfill({contentType,body}):route.fulfill({status:404})
   })
   return page
 }
 return browser
}
