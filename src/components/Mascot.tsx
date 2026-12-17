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
  const cotton = material === 'cotton';
  const body = cotton && shape === 'cloud'
    ? <path d="M16 16C19 7 26 5 34 9C39 12 42 9 48 12C57 16 53 24 57 29C64 37 58 44 51 47C47 49 48 57 38 58C33 59 31 55 24 56C14 58 10 52 10 45C10 39 2 38 4 28C6 20 14 21 16 16Z"/>
    : shape === 'cloud' ? MASCOT_LOBES.map(([cx,cy,r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r}/>)
    : shape === 'mellow' ? <path d="M2 38C2 24 14 15 32 15S62 24 62 38C62 50 54 53 32 53S2 50 2 38Z"/>
    : shape === 'drop' ? <path d="M5 38C5 25 17 23 22 16C26 11 26 5 31 5C40 5 39 17 47 20C64 26 65 49 49 56C31 65 5 57 5 38Z"/>
    : <path d="M9 29C9 13 24 10 37 13s20 13 19 27S40 58 25 55 7 43 9 29Z"/>;
  const id = React.useId().replace(/:/g, '');
  const flat=shape==='mellow';
  const felt = material === 'soft';
  const fluffy = (felt || cotton) && size >= 40;
  const glasses = accessory === 'glasses';
  const eyeY = flat ? 34 : 31.5;
  const spacing = flat ? 12.8 : glasses ? 9.2 : 5.8;
  const eyes = [32 - spacing, 32 + spacing];
  const radius = flat ? 9.1 : 7.8;
  const e = EYES[mood];
  const height = e.h * (flat ? .58 : glasses ? .84 : 1);
  const hatY = {drop: 15, cloud: 16, pebble: 19, mellow: 21}[shape];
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
        {accessory==='cap' && <linearGradient id={id+'wool'} x1=".25" y1="0" x2=".55" y2="1">
          <stop stopColor="#505052"/><stop offset=".48" stopColor="#272729"/><stop offset="1" stopColor="#101011"/>
        </linearGradient>}
        {cotton && <radialGradient id={id+'cotton'} cx=".28" cy=".22" r=".79">
          <stop stopColor="#fff" stopOpacity=".27"/>
          <stop offset=".36" stopColor="#fff" stopOpacity="0"/>
          <stop offset=".83" stopColor="#081d25" stopOpacity=".43"/>
          <stop offset="1" stopColor="#061720" stopOpacity=".22"/>
        </radialGradient>}
        {fluffy && <filter id={id+'felt'} colorInterpolationFilters="sRGB" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency={cotton ? ".67 .84" : ".83 1.12"} numOctaves="3" seed="7" result="fibres"/>
          <feDisplacementMap in="SourceGraphic" in2="fibres" scale={cotton ? .85 : 1.55} xChannelSelector="R" yChannelSelector="G" result="fuzz"/>
          <feColorMatrix in="fibres" values={cotton ? ".28 .28 .28 0 .08 .28 .28 .28 0 .08 .28 .28 .28 0 .08 0 0 0 0 1" : ".40 .40 .40 0 -.10 .40 .40 .40 0 -.10 .40 .40 .40 0 -.10 0 0 0 0 1"} result="nap"/>
          {cotton && <feGaussianBlur in="fuzz" stdDeviation=".23" result="velvet"/>}
          <feBlend in="nap" in2={cotton?'velvet':'fuzz'} mode="soft-light"/>
          <feComposite in2={cotton?'velvet':'fuzz'} operator="in"/>
        </filter>}
      </defs>
      <g className="mascot-body">
        <g filter={fluffy ? `url(#${id}felt)` : undefined}>
          <g fill={`url(#${id}b)`} style={cotton ? {filter:'saturate(1.5) brightness(.92)'} : undefined}>{body}</g>
          <g clipPath={`url(#${id}clip)`}>
            {material!=='clay' && <rect width="64" height="64" fill={`url(#${id}${cotton?'cotton':'shade'})`} opacity={material==='soft' ? .76 : 1}/>}
            {felt && fluffy && <g fill="none" stroke={tint.bottom} strokeLinecap="round">
              <path d={flat?'M9 40Q13 50 26 49':'M14 41Q16 49 25 51'} strokeWidth="1.6" strokeDasharray="1 3" opacity=".65"/>
            </g>}
            {material==='glass' && <path d="M13 30Q18 13 34 13" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".22" fill="none"/>}
          </g>
        </g>
        {(blush ?? persona.blush) && [flat?16:19,flat?48:45].map(cx=>
          <ellipse key={cx} cx={cx} cy={eyeY+(glasses?10:7)} rx="4" ry="2.3" fill="#ff7982" opacity=".85"/>)}
        <g className="mascot-eyes" fill={`url(#${id}ink)`} transform={`translate(${glasses?0:e.dx} ${glasses?e.dy*.35:e.dy})`}>
          <g className="mascot-gaze">
            {eyes.map(cx=><g key={cx} className="mascot-eye">
              {cotton ? <ellipse cx={cx} cy={eyeY} rx="2.85" ry={height/2} fill="#222326"/>
                : <rect x={cx-2.25} y={eyeY-height/2} width="4.5" height={height} rx="2.25"/>}
              {felt && size>=40 && <circle cx={cx-.65} cy={eyeY-height*.22} r=".65" fill="#fff" opacity=".48"/>}
            </g>)}
          </g>
        </g>
        {accessory==='bow' && <g fill={`url(#${id}ink)`} transform={`translate(32 ${flat?50:54}) scale(${cotton ? .86 : 1})`}>
          <path d="M0 0Q-19 -14 -17 -5V5Q-17 12 0 2Q17 12 17 5V-5Q19 -14 0 0"/>
          <rect x="-3.5" y="-4" width="7" height="9" rx="3"/>
        </g>}
        {accessory==='cap' && <g transform={`translate(30 ${hatY}) rotate(-12)`}>
          <path d="M-15 -1Q-2 -5 15 -1L14 3Q0 1 -14 3Z" fill="#171719"/>
          <path d="M-17 0C-25 -5 -15 -13 -3 -13C9 -14 22 -9 19 -3Q18 1 13 1Q0 -1 -17 0Z" fill={`url(#${id}wool)`}/>
          <path d="M-2 -12q0 -3 -2 -3" fill="none" stroke="#38383a" strokeWidth="3" strokeLinecap="round"/>
        </g>}
        {glasses && <g stroke="#282430" strokeWidth={size<36?2:1.65} strokeLinecap="round" fill="none">
          {eyes.map(cx=><circle key={cx} cx={cx} cy={eyeY} r={radius} fill="#fff" fillOpacity=".06"/>)}
          <path d={`M${eyes[0]+radius} ${eyeY} Q32 ${eyeY-2} ${eyes[1]-radius} ${eyeY} M${eyes[0]-radius} ${eyeY-1} l-3 -1 M${eyes[1]+radius} ${eyeY-1} l3 -1`}/>
        </g>}
      </g>
    </svg>
  );
}
