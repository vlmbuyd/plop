import {useSyncExternalStore} from 'react';
import {workspaceStorage} from './workspaceStorage';
export type Persona = {name: string; tint: 'mint' | 'peach' | 'sky' | 'lilac' | 'rose' | 'lemon'; blush?:boolean; accessory: 'none' | 'sprout' | 'star' | 'bow' | 'cap' | 'glasses'; shape: 'cloud' | 'drop' | 'pebble' | 'mellow'; material: 'cotton' | 'glass' | 'clay'; onboarded: boolean};
export const PERSONA_KEY = 'plop.persona';
const initial: Persona = {name: '플롭', tint: 'mint', accessory: 'none', shape: 'cloud', material: 'cotton', onboarded: false};
export function cleanPersona(value: Partial<Omit<Persona, 'material'>> & {material?: Persona['material'] | 'soft'} = {}): Persona {
  return {name: typeof value.name === 'string' ? value.name.trim().slice(0, 16) || initial.name : initial.name,
    tint: ['mint', 'peach', 'sky', 'lilac', 'rose', 'lemon'].includes(value.tint || '') ? value.tint! : 'mint',
    accessory: ['bow','cap','glasses'].includes(value.accessory || '') ? value.accessory! : 'none',
    ...(value.blush === true ? {blush:true} : {}),
    shape: ['cloud','drop','pebble','mellow'].includes(value.shape || '') ? value.shape! : 'cloud',
    material: value.material === 'glass' || value.material === 'clay' ? value.material : 'cotton', onboarded: value.onboarded === true};
}
let raw: string | null | undefined, cached = initial;
export function getPersona(): Persona {
  try { const next = workspaceStorage.getItem(PERSONA_KEY); if (next !== raw) { raw = next; cached = cleanPersona(JSON.parse(next || '{}')); } } catch { return initial; }
  return cached;
}
export function savePersona(value: Persona) {
  workspaceStorage.setItem(PERSONA_KEY, JSON.stringify(cleanPersona(value)));
  window.dispatchEvent(new Event('plop-persona'));
}
function subscribe(fn: () => void) {
  window.addEventListener('plop-persona', fn); window.addEventListener('storage', fn);
  return () => { window.removeEventListener('plop-persona', fn); window.removeEventListener('storage', fn); };
}
export const usePersona = () => useSyncExternalStore(subscribe, getPersona, () => initial);
