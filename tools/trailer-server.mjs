import {preview} from 'vite'
const app=await preview({preview:{host:'0.0.0.0',port:3000,strictPort:true},plugins:[{
 name:'trailer-attachment',
 configurePreviewServer(server){
  server.middlewares.use((req,res,next)=>{
   if(req.url==='/watch/Afterlight.mp4?download=1'){
     res.setHeader('Content-Disposition','attachment; filename="Afterlight.mp4"')
     res.setHeader('X-Content-Type-Options','nosniff')
   }
   next()
  })
 }
}]})
app.printUrls()
