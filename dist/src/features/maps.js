import {approximateText} from '../shared/location-display.js';
import {routeAnalysis} from '../shared/history.js';
import {overlayRoute,heatmapAnalysis,TRAIL_COLORS} from '../shared/map-overlays.js';
import {createMapHeatmap} from './map-heatmap.js';
import {icon} from '../components/icons.js';
import {distance,searchZoom,formatDistance} from '../shared/geo.js';
import {types} from './profiles.js';
export const layers = {demo:'Skematisk eksempel',streets:'Gadekort',satellite:'Satellit / luftfoto',outdoor:'Terræn og stier'};
const mapIds = {streets:'streets-v4',satellite:'satellite',outdoor:'outdoor-v2'};
export function createMap(id, {notice, onHome, onManual, onTracker} = {}) {
  const root = document.getElementById(id);
  if (!window.L) {root.textContent='Kortet kunne ikke indlæses.';return null;}
  const map=L.map(root,{zoomControl:false,maxZoom:20}).setView([56.55,8.314],18);
  L.control.zoom({position:'bottomright'}).addTo(map);
  let base, generation=0, errors=0,heatmap=null;
  const markers=L.layerGroup().addTo(map), path=L.layerGroup().addTo(map), homeLayer=L.layerGroup().addTo(map), phone=L.layerGroup().addTo(map), draft=L.layerGroup().addTo(map);
  const markerIcon=(type,cls='')=>L.divIcon({html:`<div class="map-marker ${cls}">${icon(type,24)}</div>`,className:cls==='home-marker'?'':'tracker-position-marker',iconSize:[42,42],iconAnchor:[21,21]});
  function photoIcon(src){const el=document.createElement('div'),img=document.createElement('img');el.className='map-marker photo-marker';img.src=src;img.alt='Profilfoto';el.append(img);return L.divIcon({html:el,className:'tracker-position-marker',iconSize:[42,42],iconAnchor:[21,21]});}
  function demo() {if(base)map.removeLayer(base);base=L.imageOverlay('./src/assets/images/demo-map.svg',[[56.544,8.300],[56.557,8.329]]).addTo(map);}
  demo();
  map.on('click',e=>onHome?.({lat:e.latlng.lat,lon:e.latlng.lng}));map.on('dragstart',()=>onManual?.());
  return {
    async layer(name,key='') {
      const current=++generation;
      if(name==='demo'){demo();return true;}
      if(!key){notice?.('De geografiske kort er endnu ikke aktiveret af Pejlo. Prøv igen senere.');return false;}
      try {
        const response=await fetch(`https://api.maptiler.com/maps/${mapIds[name]}/256/tiles.json?key=${encodeURIComponent(key)}`,{signal:AbortSignal.timeout(12000)});
        if(!response.ok)throw new Error();
        const json=await response.json();if(current!==generation)return false;
        const url=json.tiles?.[0];if(typeof url!=='string'||!url.startsWith('https://api.maptiler.com/'))throw new Error();
        if(base)map.removeLayer(base);errors=0;
        base=L.tileLayer(url,{maxZoom:20,maxNativeZoom:json.maxzoom||19,attribution:'© <a href="https://www.maptiler.com/copyright/">MapTiler</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',referrerPolicy:'strict-origin-when-cross-origin'}).addTo(map);
        base.on('tileerror',()=>{if(++errors===3)notice?.('Kortfliser kunne ikke hentes. Kontrollér internetforbindelsen, eller prøv igen senere.');});
        return true;
      } catch {if(current===generation)notice?.('Kortlaget kunne ikke indlæses. Prøv igen senere. Det tidligere lag beholdes.');return false;}
    },
    profile(p,data,{showRoute=true,showHome=true,history=false,showDistanceLine=false,showRings=false,showHeatmap=false,trailMinutes=0,trailColor=TRAIL_COLORS.orange}={}) {
      markers.clearLayers();path.clearLayers();homeLayer.clearLayers();
      if(data.position?.approximate){
        const estimate=L.circle([data.position.lat,data.position.lon],{radius:data.position.displayRadius??data.position.accuracy,color:'#a56b10',weight:2,dashArray:'5 5',fillColor:'#d9a641',fillOpacity:.16}).addTo(markers);
        estimate.bindTooltip(approximateText(data.position));
      }
      if(data.position){
        const title=p.name+(data.position.locationSource==='homeWifi'?' · Wi-Fi-estimat ved hjemmet':data.position.approximate?' · omtrentlig mobilplacering':history?' · historisk punkt':data.source==='traccar'?' · seneste position':' · eksempelposition');
        const marker=L.marker([data.position.lat,data.position.lon],{
          icon:p.photo?photoIcon(p.photo):markerIcon(types[p.type].icon),
          title:onTracker?'Vis oplysninger om '+p.name:title
        }).addTo(markers);
        if(onTracker)marker.on('click',e=>{
          if(!onTracker())onHome?.({lat:e.latlng.lat,lon:e.latlng.lng});
        });
        else{
          const label=document.createElement('span');label.textContent=p.name;
          marker.bindTooltip(label,{direction:'top'});
        }
      }
      const analysis=overlayRoute(data.route,{trailMinutes,history}),heat=showHeatmap?heatmapAnalysis(analysis.points):null;
      if(showRoute)for(const segment of analysis.segments)if(segment.length>1)L.polyline(segment.map(p=>[p.lat,p.lon]),{color:Object.values(TRAIL_COLORS).includes(trailColor)?trailColor:TRAIL_COLORS.orange,weight:4,opacity:.9}).addTo(path);
      if(showHeatmap){heatmap??=createMapHeatmap(map,L,root);heatmap.update(heat);}else heatmap?.clear();
      if(p.homeConfirmed&&showDistanceLine&&data.position)L.polyline([[p.home.lat,p.home.lon],[data.position.lat,data.position.lon]],{color:'#477fc1',weight:2,dashArray:'3 7'}).addTo(homeLayer).bindTooltip('Afstand til seneste position: '+formatDistance(distance(p.home,data.position)));
      if(p.homeConfirmed&&showRings)for(const radius of [100,250,500])L.circle([p.home.lat,p.home.lon],{radius,color:'#7c8792',weight:1,fill:false,dashArray:'2 6'}).addTo(homeLayer).bindTooltip(radius+' m fra hjem');
      if(showHome&&p.homeConfirmed){L.marker([p.home.lat,p.home.lon],{icon:markerIcon('home','home-marker'),title:'Fast udgangspunkt'}).addTo(homeLayer);(p.home.shape==='polygon'?L.polygon(p.home.points.map(v=>[v.lat,v.lon]),{color:'#8ba16f',weight:2,fillOpacity:.13}):L.circle([p.home.lat,p.home.lon],{radius:p.home.radius,color:'#8ba16f',weight:1,fillOpacity:.13})).addTo(homeLayer);}
      return {analysis,heat};
    },
    resize(){map.invalidateSize();},
    fit(p,data) {if(!p||!data)return;map.invalidateSize();map.fitBounds(L.latLngBounds([...data.route.map(p=>[p.lat,p.lon]),...(data.position?[[data.position.lat,data.position.lon]]:[]),[p.home.lat,p.home.lon],...(p.homeConfirmed&&p.home.shape==='polygon'?p.home.points.map(v=>[v.lat,v.lon]):[])]),{padding:[45,65],maxZoom:17});},
    fitRoute(route,options={}){
      const points=overlayRoute(route,options).segments.flat().map(p=>[p.lat,p.lon]);
      if(!points.length)return false;
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(points),{padding:[24,48],maxZoom:17});
      return true;
    },
    search(user,target,auto) {
      phone.clearLayers();if(!user)return;
      L.circleMarker([user.lat,user.lon],{radius:7,color:'white',weight:3,fillColor:'#477fc1',fillOpacity:1}).addTo(phone);
      L.circle([user.lat,user.lon],{radius:user.accuracy,color:'#477fc1',weight:1,fillOpacity:.07}).addTo(phone);
      L.polyline([[user.lat,user.lon],[target.lat,target.lon]],{color:'#477fc1',dashArray:'4 8',weight:2}).addTo(phone);
      if(auto){map.invalidateSize();map.fitBounds(L.latLngBounds([[user.lat,user.lon],[target.lat,target.lon]]).pad(.25),{padding:[45,55],maxZoom:searchZoom(distance(user,target),user.accuracy),animate:false});}
    },
    clear(){heatmap?.clear();draft.clearLayers();markers.clearLayers();path.clearLayers();homeLayer.clearLayers();phone.clearLayers();},
    draft(points){draft.clearLayers();if(points.length){L.polyline(points.map(v=>[v.lat,v.lon]),{color:'#a4564b',weight:3}).addTo(draft);points.forEach((v,i)=>L.circleMarker([v.lat,v.lon],{radius:7,color:'#a4564b'}).addTo(draft).bindTooltip(String(i+1)));if(points.length>=3)L.polygon(points.map(v=>[v.lat,v.lon]),{color:'#a4564b',fillOpacity:.1}).addTo(draft);}},
    draftHome(home){draft.clearLayers();if(home.shape==='polygon'){this.draft(home.points||[]);}else L.circle([home.lat,home.lon],{radius:home.radius,color:'#183e35',weight:2,fillOpacity:.14}).addTo(draft);},
    follow(point){if(point){map.invalidateSize();map.panTo([point.lat,point.lon],{animate:false});}},
    center(point){if(point){map.invalidateSize();if(point.approximate){
      // Circle.getBounds() needs an attached/projected Leaflet layer. Geographic
      // bounds work before rendering too, without creating a second map circle.
      const bounds=L.latLng(point.lat,point.lon).toBounds((point.displayRadius??point.accuracy)*2);
      map.fitBounds(bounds,{padding:[35,35],maxZoom:18,animate:false});
    }else map.setView([point.lat,point.lon],18);}},
    clearPhone(){phone.clearLayers();},
    invalidate(){map.invalidateSize();}
  };
}

