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

type Props = {size?: number; mood?: Mood; className?: string; tint?: MascotTint; shape?: Persona['shape']; material?: Persona['material']};

export function Mascot({size = 28, mood = 'idle', className = '', tint: chosenTint, shape: chosenShape, material: chosenMaterial}: Props) {
  const persona = usePersona();
  const tint = chosenTint || MASCOT_TINTS[persona.tint];
  const shape = chosenShape || persona.shape;
  const material = chosenMaterial || persona.material;
  const body = shape === 'cloud' ? MASCOT_LOBES.map(([cx,cy,r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r}/>)
    : shape === 'drop' ? <path d="M6 40C6 29 15 25 12 16Q10 8 19 13L26 18Q29 19 32 13C40 -2 48 4 45 13Q41 23 49 23C63 24 59 30 57 35C64 56 41 59 31 59C16 59 6 53 6 40Z"/>
    : <path d="M9 29C9 13 24 10 37 13s20 13 19 27S40 58 25 55 7 43 9 29Z"/>;
  const id = React.useId().replace(/:/g, '');
  const e = EYES[mood];
  return (
    <svg className={`mascot is-${mood} is-${material} shape-${shape} ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="20" y1="8" x2="40" y2="60">
          <stop offset="0" stopColor={tint.top} />
          <stop offset="1" stopColor={tint.bottom} />
        </linearGradient>
        <clipPath id={`${id}clip`}>{body}</clipPath>
        <radialGradient id={id+'shine'} cx=".38" cy=".31" r=".72">
          <stop stopColor="white" stopOpacity=".5"/>
          <stop offset=".5" stopColor="white" stopOpacity=".05"/>
          <stop offset=".84" stopColor="#32172d" stopOpacity=".22"/>
          <stop offset="1" stopColor="white" stopOpacity=".38"/>
        </radialGradient>
      </defs>
      <g className="mascot-body">
        <g fill={`url(#${id}b)`}>{body}</g>
        <g clipPath={`url(#${id}clip)`}>
          {material === 'glass' && <>
            <rect width="64" height="64" fill={`url(#${id}shine)`}/>
            <path d="M17 25Q19 22 22 22" stroke="white" strokeWidth="3.6" strokeLinecap="round" opacity=".74"/>
            <circle cx="15" cy="30" r="1.3" fill="white" opacity=".74"/>
          </>}
          {material === 'clay' && <g fill="none" stroke="white">
            {[0,1,2].map(i=><ellipse key={i} cx="30" cy="62" rx={18+i*10} ry={9+i*5} strokeWidth="2.6" opacity={.54-i*.12}/>)}
          </g>}
          {size>=32 && [19,45].map(cx=><ellipse key={cx} cx={cx} cy="39" rx="4" ry="2.3" fill="#ff867d" opacity=".55"/>)}
        </g>
        <g className="mascot-eyes" fill="#14211d" transform={`translate(${e.dx} ${e.dy})`}>
          <g className="mascot-gaze">
            <rect className="mascot-eye" x="24" y={31.5 - e.h / 2} width="4.4" height={e.h} rx="2.2" transform="rotate(-6 26.2 31.5)" />
            <rect className="mascot-eye" x="35.6" y={31.5 - e.h / 2} width="4.4" height={e.h} rx="2.2" transform="rotate(-6 37.8 31.5)" />
          </g>
        </g>
      </g>
    </svg>
  );
}
