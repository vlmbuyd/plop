import {usePersona, type Persona} from '../persona';
import React from 'react';

/**
 * 플롭's character: a soft mint cloud with two little pill eyes. The silhouette stays simple,
 * no mouth, so it reads at 20px as well as on the app icon. `mood` moves the
 * eyes; CSS adds the blink, the glance around while thinking and the squash
 * while listening. `tint` swaps the two body colors for later customization.
 */
export type Mood = 'idle' | 'thinking' | 'happy' | 'listening';

/** Top and bottom of the body gradient. */
export type MascotTint = {top: string; bottom: string};
export const MASCOT_TINTS = {
  mint: {top: '#7fe0c4', bottom: '#4fb79b'},
  peach: {top: '#ffb464', bottom: '#f4793d'},
  sky: {top: '#9cc8ff', bottom: '#6b9be6'},
  rose: {top:'#ffabc1',bottom:'#de6084'},
  lemon: {top:'#f6df81',bottom:'#dda739'},
  lilac: {top: '#cdb2f7', bottom: '#a184dc'},
} satisfies Record<string, MascotTint>;

/** The cloud as circles of one color; drawn together they make one puffy shape. */
export const MASCOT_LOBES: [number, number, number][] = [
  [32, 35, 18], [20, 26, 11], [32, 19.5, 12], [44, 26, 11], [49.5, 38, 10], [42, 48.5, 11], [22, 48.5, 11], [14.5, 38, 10], [32, 49.5, 12],
];

const EYES: Record<Mood, {dx: number; dy: number; h: number}> = {
  idle: {dx: 0, dy: 0, h: 8},
  happy: {dx: 0, dy: 1, h: 5},
  thinking: {dx: 2, dy: -2.5, h: 7},
  listening: {dx: 0, dy: 0, h: 9.5},
};

type Props = {accessory?:Persona['accessory']; blush?:boolean; size?: number; mood?: Mood; className?: string; tint?: MascotTint; shape?: Persona['shape']; material?: Persona['material']};

export function Mascot({size = 28, mood = 'idle', className = '', tint: chosenTint, shape: chosenShape, material: chosenMaterial, accessory: chosenAccessory, blush}: Props) {
  const persona = usePersona();
  const accessory = chosenAccessory ?? persona.accessory;
  const tint = chosenTint || MASCOT_TINTS[persona.tint];
  const shape = chosenShape || persona.shape;
  const material = chosenMaterial || persona.material;
  const matte = material === 'clay';
  const cotton = material === 'cotton';
  const lighting = './textures/'+shape+'.png';
  const body = shape === 'cloud' ? MASCOT_LOBES.map(([cx,cy,r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r}/>)
    : shape === 'mellow' ? <path d="M2 38C2 24 14 15 32 15S62 24 62 38C62 50 54 53 32 53S2 50 2 38Z"/>
    : shape === 'drop' ? <path d="M5 38C5 25 17 23 22 16C26 11 26 5 31 5C40 5 39 17 47 20C64 26 65 49 49 56C31 65 5 57 5 38Z"/>
    : <path d="M9 29C9 13 24 10 37 13s20 13 19 27S40 58 25 55 7 43 9 29Z"/>;
  const id = React.useId().replace(/:/g, '');
  const flat=shape==='mellow';
  const fluffy = cotton && size >= 40;
  const glasses = accessory === 'glasses';
  const eyeY = flat ? 34 : 31.5;
  const spacing = flat ? 14 : 8.25;
  const eyes = [32 - spacing, 32 + spacing];
  // The frames sit slightly outside the pupils so the bridge has room.
  const frameOffset = flat ? 14 : 10.25;
  const radius = flat ? 10 : 8.85;
  const e = EYES[mood];
  const height = e.h * (flat ? .58 : .92);
  const hatY = {drop: 15, cloud: 16, pebble: 19, mellow: 21}[shape];
  return (
    <svg className={`mascot is-${mood} is-${material} shape-${shape} ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="20" y1="8" x2="40" y2="60">
          <stop offset="0" stopColor={tint.top} />
          <stop offset="1" stopColor={tint.bottom} />
        </linearGradient>
        <clipPath id={`${id}clip`}>{body}</clipPath>
        <radialGradient id={id+'shade'} cx=".34" cy=".24" r=".78">
          <stop stopColor="#fff" stopOpacity=".6"/>
          <stop offset=".46" stopColor="white" stopOpacity="0"/>
          <stop offset=".88" stopColor="#191021" stopOpacity=".32"/>
          <stop offset="1" stopColor="#111426" stopOpacity=".16"/>
        </radialGradient>
        <radialGradient id={id+'glaze'}>
          <stop stopColor="#fff" stopOpacity=".77"/>
          <stop offset="1" stopColor="#fff" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id={id+'cheek'}>
          <stop stopColor="#ff8491" stopOpacity=".58"/>
          <stop offset=".58" stopColor="#ff8491" stopOpacity=".4"/>
          <stop offset="1" stopColor="#ff8491" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={id+'ink'} x2=".4" y2="1">
          <stop stopColor="#47484e"/><stop offset="1" stopColor="#121216"/>
        </linearGradient>
        {accessory==='cap' && <linearGradient id={id+'wool'} x1=".25" y1="0" x2=".55" y2="1">
          <stop stopColor="#505052"/><stop offset=".48" stopColor="#272729"/><stop offset="1" stopColor="#101011"/>
        </linearGradient>}
        <radialGradient id={id+'eye'} cx=".33" cy=".26" r=".78">
          <stop stopColor={material==='glass'?'#44414a':'#373435'}/>
          <stop offset=".49" stopColor={cotton?'#272625':'#212029'}/>
          <stop offset=".88" stopColor="#111117"/>
          <stop offset="1" stopColor="#27262a"/>
        </radialGradient>
        <radialGradient id={id+'seat'}>
          <stop stopOpacity=".4"/><stop offset=".62" stopOpacity=".18"/><stop offset="1" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <g className="mascot-body">
        <g clipPath={`url(#${id}clip)`} style={{isolation:'isolate'}}>
          <rect width="64" height="64" fill={matte ? tint.top : `url(#${id}b)`}/>
          {!matte && <image href={lighting} width="64" height="64" style={{mixBlendMode:'hard-light'}}
            opacity={cotton ? .72 : .4}/>}
          {fluffy && <image href="./textures/fibres.png" width="64" height="64" style={{mixBlendMode:'hard-light'}} opacity=".48"/>}
          {material==='glass' && <ellipse cx="23" cy={flat?22:18} rx="11" ry="4.5" transform={`rotate(-22 23 ${flat?22:18})`} fill={`url(#${id}glaze)`}/>}
          {material==='glass' && <rect width="64" height="64" fill={`url(#${id}shade)`}/>}
        </g>
        {(blush ?? persona.blush) && [flat?16:19,flat?48:45].map(cx=>
          <ellipse key={cx} cx={cx} cy={eyeY+9.5} rx="4.8" ry="2.9" fill={`url(#${id}cheek)`}/>)}
        <g className="mascot-eyes" fill={matte ? '#242429' : `url(#${id}ink)`} transform={`translate(${e.dx} ${e.dy})`}>
          <g className="mascot-gaze">
            {eyes.map(cx=><g key={cx} className="mascot-eye">
              {!matte && <ellipse cx={cx+.12} cy={eyeY+.32} rx="3.7" ry={height*.69} fill={`url(#${id}seat)`} opacity=".52"/>}
              <ellipse cx={cx} cy={eyeY} rx={flat ? 2.15 : 2.5} ry={height/2} fill={matte ? '#222128' : `url(#${id}eye)`}/>
            </g>)}
          </g>
        </g>
        {accessory==='bow' && <g fill={matte ? '#242429' : `url(#${id}ink)`} transform={`translate(32 ${flat?50:54}) scale(${cotton ? .86 : 1})`}>
          <path d="M0 0Q-19 -14 -17 -5V5Q-17 12 0 2Q17 12 17 5V-5Q19 -14 0 0"/>
          <rect x="-3.5" y="-4" width="7" height="9" rx="3"/>
        </g>}
        {accessory==='cap' && <g transform={`translate(30 ${hatY}) rotate(-12)`}>
          <path d="M-15 -1Q-2 -5 15 -1L14 3Q0 1 -14 3Z" fill="#171719"/>
          <path d="M-17 0C-25 -5 -15 -13 -3 -13C9 -14 22 -9 19 -3Q18 1 13 1Q0 -1 -17 0Z" fill={matte ? '#252528' : `url(#${id}wool)`}/>
          <path d="M-2 -12q0 -3 -2 -3" fill="none" stroke="#38383a" strokeWidth="3" strokeLinecap="round"/>
        </g>}
        {glasses && <g stroke="#282430" strokeWidth={size<36?1.85:1.45} strokeLinecap="round" fill="none">
          {[32-frameOffset,32+frameOffset].map(cx=><circle key={cx} cx={cx} cy={eyeY} r={radius} />)}
          <path d={`M${32-frameOffset+radius} ${eyeY} Q32 ${eyeY-2} ${32+frameOffset-radius} ${eyeY} M${32-frameOffset-radius} ${eyeY-1} l-4 -1 M${32+frameOffset+radius} ${eyeY-1} l4 -1`}/>
        </g>}
      </g>
    </svg>
  );
}
