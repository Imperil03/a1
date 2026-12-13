// Только подготовка статических схем. При открытии сайта не нужны MapLibre или API карт.
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const { offices } = require('./components/offices.json');

// Названия и геометрия из OpenStreetMap через OpenFreeMap / OpenMapTiles.
const tiles = 'https://tiles.openfreemap.org/planet';
const credit = 'OpenFreeMap © OpenMapTiles © OpenStreetMap contributors';
function style(street) {
  const layers = [{ id:'paper', type:'background', paint:{'background-color':'#f3f0e9'} }];
  function layer(id, source, type, paint, filter, layout) {
    const spec = {id, source:'osm', 'source-layer':source, type, paint};
    if (filter) spec.filter=filter;
    if (layout) spec.layout=layout;
    layers.push(spec);
  }
  const kind = (...values) => ['in',['get','class'],['literal',values]];
  const fill = (color) => ({'fill-color':color});
  for (const source of ['landuse','landcover','park']) {
    layer(source,source,'fill',fill('#d1e3c9'),source==='park' ? undefined :
      kind('wood','meadow','grass','park','garden','village_green','forest','allotments','cemetery'));
  }
  layer('water','water','fill',fill('#b2d7ed'));
  layer('school','landuse','fill',fill('#f9e4ca'),kind('school','university','kindergarten'));
  const streets = [
    [['path','pedestrian'],2.4,'#fcfbf8'],
    [['service','track'],4.8,'#ffffff'],
    [['minor','unclassified','residential'],9,'#ffffff'],
    [['tertiary','secondary'],14,'#fce2a2'],
    [['primary','trunk','motorway'],16,'#ffd687']
  ];
  for (const casing of [true,false]) for (const [road,width,color] of streets) {
    if (casing && width < 5) continue;
    layer(road[0]+(casing?'-edge':''),'transportation','line',{
      'line-width':width+(casing?2:0), 'line-color':casing?'#e2dcd3':color,
    },kind(...road),{'line-join':'round','line-cap':'round'});
  }
  layer('buildings','building','fill',{'fill-color':'#dfd7cf','fill-outline-color':'#cec4bb'});
  const font=['Noto Sans Regular'];
  function label(id,source,field,size,color,layout={},filter) {
    layer(id,source,'symbol',{'text-color':color,'text-halo-color':'#fffcf6',
      'text-halo-width':1.55},filter,{'text-field':field,'text-font':font,'text-size':size,...layout});
  }
  label('numbers','housenumber',['get','housenumber'],14,'#675d5e',{'text-padding':6});
  label('stops','poi',['get','name'],13,'#306789',{'text-padding':7},['==',['get','subclass'],'bus_stop']);
  label('roads','transportation_name',['coalesce',['get','name:ru'],['get','name']],16,'#403443',
    {'symbol-placement':'line','symbol-spacing':260,'text-padding':3},
    ['all',['!',kind('path','service','track')],['!=',['get','name'],street]]);
  return {version:8,sources:{osm:{type:'vector',url:tiles,attribution:credit}},
    glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', layers};
}

async function render() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_EXE,args:['--enable-gpu']});
  try {
    const page = await browser.newPage({deviceScaleFactor:2});
    page.on('console', m=>console.log(m.text()));
    await page.setContent('<style>*{margin:0}</style><div id="plan"></div>');
    await page.addScriptTag({path:require.resolve('maplibre-gl')});
    for (const [id,office] of Object.entries(offices)) {
      const center=office.point.split(',').map(Number);
      const street=office.address.split(',')[0];
      for(const [suffix,width,height,zoom] of [['',1080,390,15.42],['-mobile',490,322,15.1]]){
        const url = await page.evaluate(async ({center,style,width,height,zoom,street})=>{
          const target=document.querySelector('#plan');
          Object.assign(target.style,{width:width+'px',height:height+'px'});
          const map=new maplibregl.Map({container:target,style,center,zoom,fadeDuration:0,
            interactive:false,attributionControl:false,canvasContextAttributes:{preserveDrawingBuffer:true}});
          const errors=[];
          map.on('error',e=>{errors.push(e.error.message);console.log(e.error.message)});
          await Promise.race([map.once('idle'),new Promise((_,reject) =>
            setTimeout(()=>reject(Error('Карта не загрузилась')),30000))]);
          const hits=map.queryRenderedFeatures([width/2,height/2],{layers:['buildings']});
          if(!hits.length || errors.length)throw Error('Проверьте данные и положение здания: '+errors.join(' '));
          // Один объект слоя может объединять множество несвязанных зданий.
          const [x,y]=center;
          function inside(ring) {
            return ring.reduce((state,[ax,ay],i) => {
              const [bx,by]=ring[(i+1)%ring.length];
              if ((ay>y)!=(by>y) && x < ax+(bx-ax)*(y-ay)/(by-ay)) return !state;
              return state;
            },false);
          }
          const shells=hits.flatMap(({geometry:g}) =>
            g.type==='Polygon' ? [g.coordinates] : g.coordinates
          ).filter(([outline,...holes])=>inside(outline)&&!holes.some(inside));
          if(!shells.length) throw Error('Точка вышла за границу здания');
          map.addSource('address',{type:'geojson',data:{type:'MultiPolygon',coordinates:shells}});
          map.addLayer({id:'office',source:'address',type:'fill',paint:{
            'fill-color':'#f5b388','fill-outline-color':'#d65d26'
          }},'numbers');
          // Подписываем улицу у офиса, чтобы её название не ушло за край на телефоне.
          const lines=map.querySourceFeatures('osm',{sourceLayer:'transportation_name',
            filter:['==',['get','name'],street]});
          const mid=map.project(center);
          let distance=Infinity, point, angle;
          for(const {geometry:g} of lines) {
            for(const line of g.type==='LineString' ? [g.coordinates] : g.coordinates) {
              for(let i=1;i<line.length;i++){
                const a=map.project(line[i-1]), delta=map.project(line[i]).sub(a);
                const t=Math.max(0, Math.min(1,((mid.x-a.x)*delta.x+(mid.y-a.y)*delta.y)/delta.mag()**2));
                const near=a.add(delta.mult(t));
                if(near.dist(mid)>=distance) continue;
                distance=near.dist(mid);
                point=map.unproject(near).toArray();
                angle=Math.atan(delta.y/delta.x)*180/Math.PI;
              }
            }
          }
          if (!point) throw Error('Улица не найдена: '+street);
          map.addSource('street',{type:'geojson',data:{type:'Point',coordinates:point}});
          map.addLayer({id:'street',type:'symbol',source:'street',
            layout:{'text-field':street.replace('улица ','ул. '),'text-size':17,
              'text-font':['Noto Sans Regular'],'text-rotate':angle,'text-max-width':22},
            paint:{'text-color':'#403443','text-halo-color':'#fffcf6','text-halo-width':1.8}});
          await map.once('idle');
          if (errors.length) throw Error(errors.join(' '));
          const image=map.getCanvas().toDataURL('image/webp',.94);
          map.remove();
          return image;
        },{center,style:style(street),width,height,zoom,street});
        const file = 'office-'+id+suffix+'.webp';
        const output=path.resolve(__dirname,'../assets/contacts',file);
        await fs.writeFile(output,Buffer.from(url.split(',')[1],'base64'));
        await fs.writeFile(output+'.json',JSON.stringify({source:tiles,credit,center,zoom,
          prompt:'Схема по геоданным '+credit+' ('+tiles+'). Подготовлена через MapLibre GL JS.',
          license:'https://www.openstreetmap.org/copyright',generator:'tools/office-maps.cjs'},null,2)+'\n');
        console.log(file,width*2,height*2);
      }
    }
  } finally { await browser.close(); }
}
render().catch(e=>{console.error(e);process.exitCode=1});
