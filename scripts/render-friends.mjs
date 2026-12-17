// Run with node scripts/render-friends.mjs (requires ffmpeg). Bake lighting once,
// leaving the SVG silhouette, tint, animated eyes and accessories independent.
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const code=readFileSync('src/components/Mascot.tsx','utf8');
const lobes=JSON.parse(code.split('MASCOT_LOBES: [number, number, number][] = ')[1].split(';')[0].replace(/,\s*\]/g,']'));
const size=768, unit=size/64;
let seed=311;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5;}
function write(name,light){
  const result=spawnSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','gray','-video_size',size+'x'+size,'-i','-','-frames:v','1','public/textures/'+name+'.png'],{input:Buffer.from(light)});
  if(result.status!==0)throw Error(result.stderr.toString());
}
function blur(src,r){
  const out=new Float32Array(src.length);
  for(let y=0;y<size;y++){
    let sum=0;
    for(let x=-r;x<size+r;x++){
      sum+=(src[y*size+Math.min(size-1,Math.max(0,x))]);
      if(x>r)sum-=src[y*size+Math.max(0,x-2*r-1)];
      if(x>=r)out[(x-r)*size+y]=sum/(2*r+1);
    }
  }
  return out;
}
const soften=(data,r)=>blur(blur(data,r),r);
for(const name of ['cloud','pebble','mellow','drop']){
  const height=new Float32Array(size*size);
  for(let i=0;i<height.length;i++){
    const x=(i%size+.5)/unit, y=(Math.floor(i/size)+.5)/unit;
    let d;
    if(name==='cloud'){
      d=Math.min(...lobes.map(([u,v,r])=>Math.hypot(x-u,y-v)-r));
    }else if(name==='drop'){
      d=Math.min(Math.hypot(x-32,(y-39)*1.28)-27,Math.hypot(x-31,(y-27)*.55)-12);
    }else if(name==='mellow'){
      d=Math.hypot(x-32,(y-35)*1.56)-30;
    }else{
      d=Math.hypot(x-32-.23*(y-34),(y-34)*1.06)-24;
    }
    height[i]=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,1+d/28),2)))*20;
  }
  const base=soften(soften(height,30),28);
  const light=new Uint8ClampedArray(height.length);
  for(let i=size;i<height.length-size;i++){
    const dx=(base[i-1]-base[i+1])*unit/2,dy=(base[i-size]-base[i+size])*unit/2;
    const len=Math.hypot(dx,dy,1);
    const sun=(-.54*dx-.69*dy+.48)/len;
    const rim=Math.pow(1-1/len,2);
    light[i]=106+sun*86+rim*75;
  }
  write(name,light);
}
const grain=Float32Array.from({length:size*size},noise);
const clumps=soften(grain,4);
const fibre=new Uint8ClampedArray(grain.length);
for(let i=0;i<grain.length;i++){
  fibre[i]=128+grain[i]*92+(grain[i+size-1]||0)*52+clumps[i]*188;
}
write('fibres',fibre);
