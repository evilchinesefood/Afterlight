// Shared UV chart for the model builders and the offline art scripts.
// A gutter on every edge protects text and trim when mipmapped.
export function layout(size,boxes,pad=5){
 const out={width:size,height:size}
 for(const [key,[x,y,w,h]] of Object.entries(boxes))
   out[key]=[x+pad,y+pad,w-2*pad,h-2*pad]
 return out
}
export const motor=layout(2048,{
 police:[0,0,1024,320],taxi:[1024,0,1024,320],
 doors:[0,320,1024,320],wood:[1024,320,1024,320],
 wind:[0,640,512,256],cracked:[512,640,512,256],side:[1024,640,512,256],hood:[1536,640,512,384],
 tire:[0,896,512,512],spoke:[512,896,512,512],
 tread:[1024,896,256,256],paint:[1280,896,256,256],rust:[1536,1024,256,256],alloy:[1792,1024,256,256],
 hub:[1024,1152,256,256],char:[1280,1152,256,256],
 beam:[1536,1280,256,128],tail:[1792,1280,256,128],
 plate:[0,1408,192,80],fastback:[192,1408,192,80],wagon:[0,1488,192,80],wreck:[192,1488,192,80],
 unit:[384,1408,384,160],cab:[768,1408,192,80],rescue:[960,1408,192,80],works:[768,1488,192,80],silver:[960,1488,192,80],
 grille:[1152,1408,512,160],rack:[1664,1408,384,160],
 cowl:[0,1568,512,224],white:[512,1568,128,128],seat:[640,1568,256,224],
 spot:[896,1568,256,224],rotor:[1152,1568,256,224],dash:[1408,1568,256,224],
 taxiLight:[1664,1568,384,160],trim:[512,1696,128,96],chrome:[1664,1728,384,64],
 skyline:[0,1792,2048,256]
})

// Salvage cases, first aid, radio equipment and the emergency beacon.
export const stores=layout(1536,{
 1:[0,0,512,160],2:[512,0,512,160],3:[1024,0,512,160],
 4:[0,160,512,160],5:[512,160,512,160],supply:[1024,160,512,160],
 med:[0,320,512,160],fuse:[512,320,512,160],relief:[1024,320,512,160],
 polymer:[0,480,256,256],metal:[256,480,256,256],wood:[512,480,512,160],fabric:[1024,480,256,256],cross:[1280,480,256,256],
 foam:[512,640,256,128],strap:[768,640,256,128],
 tag:[0,736,256,160],bolt:[256,736,128,128],canvas:[384,736,128,160],
 caution:[512,768,512,96],circuit:[1024,736,256,288],band:[1280,736,256,288],
 arrow:[0,896,128,128],signal:[128,896,256,128],white:[384,896,128,128],foil:[512,864,512,160],
 radio:[0,1024,768,384],dial:[768,1024,256,256],dial2:[1024,1024,256,256],
 speaker:[1280,1024,256,256],switches:[768,1280,256,256],vent:[1024,1280,256,256],ac:[1280,1280,256,256],
 channel:[0,1408,512,128],panel:[512,1408,256,128]
})

// Roadside print, cardboard, cast iron, glass, refuse and transparent
// asphalt decals share a single texture and a consistent unit of scale.
export const litter=layout(2048,{
 paper:[0,0,512,640],flyer:[512,0,384,512],map:[896,0,384,512],
 receipt:[512,512,192,256],pass:[704,512,320,128],tape:[1024,512,256,128],
 cola:[1280,0,384,256],soda:[1280,256,384,256],bottle:[1664,0,384,256],cup:[1664,256,384,256],
 pizza:[0,640,384,384],corrugated:[384,768,320,256],parcel:[704,640,576,384],
 sewer:[1280,512,512,512],tin:[1792,512,256,256],strip:[1792,768,256,256],
 sack:[0,1024,512,512],drain:[512,1024,512,320],
 apron:[512,1344,512,192],wrapper:[1024,1024,384,256],rubber:[1408,1024,128,256],
 denim:[1024,1280,256,256],alloy:[1280,1280,128,256],white:[1408,1280,128,128],stone:[1408,1408,128,128],
 oil:[1536,1024,512,512],
 leaves:[0,1536,1024,256],crushed:[0,1792,1024,256],
 skid:[1024,1536,1024,256],rubble:[1024,1792,512,256],glass:[1536,1792,512,256]
})

// Fleet graphics and shop goods from the people who occupied Greyhaven.
export const trade=layout(2048,{
 ambulance:[0,0,1024,384],service:[1024,0,1024,384],
 aid:[0,384,320,256],electric:[320,384,320,256],medic:[640,384,448,144],
 county:[1088,384,448,144],burnish:[640,528,448,112],brake:[1088,528,448,112],
 plus:[1536,384,256,256],van:[1792,384,256,256],
 balm:[0,640,256,288],red:[256,640,256,288],vita:[512,640,256,288],milk:[768,640,256,288],
 oat:[1024,640,256,288],tea:[1280,640,256,288],mint:[1536,640,256,288],wash:[1792,640,256,288],
 auto:[0,928,256,288],coffee:[256,928,256,288],cola:[512,928,256,288],cherry:[768,928,256,288],
 pasta:[1024,928,256,288],can:[1280,928,256,288],napkin:[1536,928,256,288],sauce:[1792,928,256,288],
 keyboard:[0,1216,384,256],till:[384,1216,512,256],bill:[896,1216,256,384],tray:[1152,1216,448,256],sale:[1600,1216,448,256],
 price:[0,1472,384,128],panel:[384,1472,512,128],label:[1152,1472,448,128],fabric:[1600,1472,448,128],
 chair:[0,1600,512,448],carton:[512,1600,512,448],
 menu:[1024,1600,320,448],chrome:[1344,1600,192,192],white:[1344,1792,192,256],
 timber:[1536,1600,512,256],pricebar:[1536,1856,512,192]
})

// The two field notes share their page with camp fabrics and equipment.
export const shelter=layout(1536,{
 south:[0,0,512,640],north:[0,640,512,640],noteTape:[0,1280,256,128],foil:[256,1280,256,128],
 transceiver:[0,1408,384,128],polish:[384,1408,128,128],
 canvas:[512,0,512,512],flap:[1024,0,320,512],strap:[1344,0,192,512],
 timber:[512,512,512,192],crackle:[1024,512,256,192],metal:[1280,512,256,192],
 barrel:[512,704,1024,384],relief:[512,1088,512,192],zip:[1024,1088,256,192],tin:[1280,1088,256,192],
 kit:[512,1280,384,256],weave:[896,1280,256,256],stitched:[1152,1280,256,256],
 white:[1408,1280,128,128],bolt:[1408,1408,128,128]
})
