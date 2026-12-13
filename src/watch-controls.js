const $=selector=>document.querySelector(selector)
export function loadFilm(showcase){
  const film=$('video'),start=$('#start')
  const link=$('#download')
  link.href=showcase
  // Reuse the already buffered MP4 for an ordinary click. Keep the public
  // URL on the link so sharing or saving it before Play works too.
  link.addEventListener('click',event=>{
    if(!film.src.startsWith('blob:')||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return
    event.preventDefault()
    const local=document.createElement('a')
    local.download=link.download
    local.href=film.src
    local.click()
  })
  // This static host can return the whole MP4 for a Range request. A local
  // blob gives the video element a seekable file, including on mobile. Wait
  // for Play so people comparing stills never have to fetch the clip.
  const notice=$('#video-status')
  function status(message=''){
   notice.textContent=message
   notice.hidden=!message
  }
  function play(){
   start.disabled=false
   film.controls=true
   film.play().catch(()=>{
     start.hidden=false
     status(film.error?'Video unavailable. Try Download MP4.':'Press play to continue.')
   })
  }
  function prepare(){
   if(film.src&&!film.error)return play()
   start.disabled=true
   status('Loading video…')
   const req=new XMLHttpRequest()
   req.open('GET',showcase)
   req.responseType='blob'
   req.onprogress=e=>{
     if(e.lengthComputable&&e.total)status('Loading video  '+Math.round(100*e.loaded/e.total)+'%')
   }
   req.onerror=req.onabort=()=>{
     start.disabled=false
     status('Couldn’t load the video. Press play to retry.')
   }
   req.onload=()=>{
     if(req.status!==200||!req.response?.size)return req.onerror()
     if(film.src.startsWith('blob:'))URL.revokeObjectURL(film.src)
     film.src=URL.createObjectURL(req.response)
     play()
   }
   req.send()
  }
  start.hidden=false
  start.onclick=prepare
  film.onplay=()=>{status();start.hidden=true}
  film.onended=()=>{start.hidden=false}
  film.onerror=()=>{
   start.disabled=false;start.hidden=false
   status('Video unavailable. Try Download MP4.')
  }
}

export function comparison(){
  const slide=$('.show input')
  slide.oninput=()=>$('.show').style.setProperty('--split',slide.value+'%')
  slide.oninput()
}
