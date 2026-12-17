import {usePersona, type Persona} from '../persona';
import React from 'react';

/**
 * 플롭's character: a soft mint cloud with two little pill eyes. Flat and simple,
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
  const body = shape === 'cloud' ? MASCOT_LOBES.map(([cx,cy,r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r}/>)
    : shape === 'mellow' ? <path d="M2 38C2 24 14 15 32 15S62 24 62 38C62 50 54 53 32 53S2 50 2 38Z"/>
    : shape === 'drop' ? <path d="M5 38C5 25 17 23 22 16C26 11 26 5 31 5C40 5 39 17 47 20C64 26 65 49 49 56C31 65 5 57 5 38Z"/>
    : <path d="M9 29C9 13 24 10 37 13s20 13 19 27S40 58 25 55 7 43 9 29Z"/>;
  const id = React.useId().replace(/:/g, '');
  const flat=shape==='mellow';
  const e = EYES[mood];
  return (
    <svg className={`mascot is-${mood} is-${material} shape-${shape} ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="20" y1="8" x2="40" y2="60">
          <stop offset="0" stopColor={tint.top} />
          <stop offset="1" stopColor={tint.bottom} />
        </linearGradient>
        <clipPath id={`${id}clip`}>{body}</clipPath>
        <radialGradient id={id+'shade'} cx=".32" cy=".22" r=".82">
          <stop stopColor="#fff" stopOpacity=".56"/>
          <stop offset=".46" stopColor="white" stopOpacity="0"/>
          <stop offset=".88" stopColor="#191021" stopOpacity=".38"/>
          <stop offset="1" stopColor="#111426" stopOpacity=".16"/>
        </radialGradient>
        <linearGradient id={id+'ink'} x2=".4" y2="1">
          <stop stopColor="#47484e"/><stop offset="1" stopColor="#121216"/>
        </linearGradient>
        {material==='soft' && size>=40 && <filter id={id+'felt'} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".95" numOctaves="3" stitchTiles="stitch"/>
          <feColorMatrix type="saturate" values="0"/>
        </filter>}
      </defs>
      <g className="mascot-body">
        <g fill={`url(#${id}b)`}>{body}</g>
        <g clipPath={`url(#${id}clip)`}>
          {material!=='clay' && <rect width="64" height="64" fill={`url(#${id}shade)`} opacity={material==='soft' ? .76 : 1}/>}
          {material==='soft' && size>=40 && <rect width="64" height="64" filter={`url(#${id}felt)`} opacity=".65" style={{mixBlendMode:'overlay'}}/>}
          {material==='glass' && <path d="M13 30Q18 13 34 13" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".22" fill="none"/>}
          {(blush ?? persona.blush) && [19,45].map(cx=><ellipse key={cx} cx={cx} cy="39" rx="4" ry="2.3" fill="#ff7982" opacity=".8"/>)}
        </g>
        <g className="mascot-eyes" fill={`url(#${id}ink)`} transform={`translate(${e.dx} ${e.dy})`}>
          <g className="mascot-gaze">
            <rect className="mascot-eye" x={flat?17:24} y={flat?32:31.5 - e.h / 2} width="4.4" height={flat?e.h*.58:e.h} rx="2.2" transform="rotate(-6 26.2 31.5)" />
            <rect className="mascot-eye" x={flat?42.6:35.6} y={flat?32:31.5 - e.h / 2} width="4.4" height={flat?e.h*.58:e.h} rx="2.2" transform="rotate(-6 37.8 31.5)" />
          </g>
        </g>
        {accessory==='bow' && <g fill={`url(#${id}ink)`} transform={flat?"translate(32 50)":"translate(32 54)"}>
          <path d="M0 0Q-19 -14 -17 -5V5Q-17 12 0 2Q17 12 17 5V-5Q19 -14 0 0"/>
          <rect x="-3.5" y="-4" width="7" height="9" rx="3"/>
        </g>}
        {accessory==='cap' && <g transform={(flat?"translate(0 6) ":"")+"rotate(-13 32 16)"} fill={`url(#${id}ink)`}>
          <path d="M15 16C16 -4 45 -4 46 16Z"/><rect x="9" y="13" width="39" height="5" rx="2.5"/>
          <circle cx="30" cy="9" r="2" fill={tint.top}/>
        </g>}
        {accessory==='glasses' && <g transform={flat?"translate(0 2)":undefined} stroke="#26242c" strokeWidth="2" fill="none">
          <circle cx="22" cy="32" r="9"/><circle cx="42" cy="32" r="9"/><path d="M31 32h2M9 29l4 1M51 30l4 -1"/>
        </g>}
      </g>
    </svg>
  );
}
