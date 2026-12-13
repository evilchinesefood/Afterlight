// Keep public release downloads addressable without a portal or a session.
// All runtime game assets retain their content hashes.
function assetFileNames(asset){
 const file=asset.names?.[0]||asset.name
 if(file==='Afterlight.zip')return 'downloads/Afterlight-1.7-Blackout.zip'
 if(/^Afterlight-1\.(7-Blackout|8-Arsenal)\.(pdf|mp4|zip)$/.test(file))return 'downloads/[name][extname]'
 return 'assets/[name]-[hash][extname]'
}
export default {
 base:'./',
 server:{hmr:false},
 build:{rollupOptions:{input:['index.html','watch.html'],output:{assetFileNames}}}
}
