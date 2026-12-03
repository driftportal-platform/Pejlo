// Small local Canvas overlay: no third-party heatmap service or location upload.
export function createMapHeatmap(map,L,root){
 let canvas=null,cells=[],max=0;
 const doc=root.ownerDocument||document;
 function draw(){
  if(!canvas)return;
  const size=map.getSize(),dpr=Math.min(globalThis.devicePixelRatio||1,2);
  canvas.width=Math.round(size.x*dpr);canvas.height=Math.round(size.y*dpr);canvas.style.width=size.x+'px';canvas.style.height=size.y+'px';
  L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([0,0]));
  const context=canvas.getContext('2d');if(!context||size.x<=0||size.y<=0)return;context.scale(dpr,dpr);
  for(const cell of cells){
   const p=map.latLngToContainerPoint([cell.lat,cell.lon]),near=map.latLngToContainerPoint([cell.lat+25/111195,cell.lon]);
   const radius=Math.max(10,Math.min(60,Math.abs(near.y-p.y))),strength=max?cell.seconds/max:0;
   if(p.x < -radius||p.y < -radius||p.x>size.x+radius||p.y>size.y+radius)continue;
   const hue=120*(1-Math.sqrt(strength)),gradient=context.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
   gradient.addColorStop(0,`hsla(${hue},95%,45%,.62)`);gradient.addColorStop(.45,`hsla(${hue},95%,48%,.38)`);gradient.addColorStop(1,`hsla(${hue},95%,48%,0)`);
   context.fillStyle=gradient;context.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);
  }
 }
 function clear(){if(canvas){map.off('moveend zoomend resize',draw);canvas.remove();canvas=null;}cells=[];max=0;}
 return {update(analysis){cells=analysis.cells;max=analysis.max;
  if(!cells.length){clear();return;}
  if(!canvas){canvas=doc.createElement('canvas');canvas.className='map-heatmap-canvas leaflet-zoom-hide';canvas.setAttribute('aria-hidden','true');canvas.style.pointerEvents='none';map.getPanes().overlayPane.prepend(canvas);map.on('moveend zoomend resize',draw);}
  draw();
 },clear};
}
