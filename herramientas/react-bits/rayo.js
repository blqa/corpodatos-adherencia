import { h, capa, oscuro, conFondos } from './nucleo.js';
import ElectricBorder from 'rb/Animations/ElectricBorder/ElectricBorder.jsx';
/** Rayo alrededor de algo, solo mientras cuando() sea cierto */
export const rayo = (host, cuando) => capa(host, 'rayo', () => h(ElectricBorder, { color: oscuro() ? '#ff8593' : '#d3123a', theme: oscuro() ? 'dark' : 'light', borderRadius: 18, thickness: 1.6, chaos: .35, spread: .45, speed: .7, arcs: .6, intensity: .8, glow: .5, interactive: false, style: { position: 'absolute', inset: '-10px -18px' } }), { clase: 'rb-rayo', si: () => conFondos() && cuando() });
