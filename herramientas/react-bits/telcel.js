import { h, capa, oscuro, quieto } from './nucleo.js';
import Grainient from 'rb/Backgrounds/Grainient/Grainient.jsx';
/** Degradado vivo con los azules de Telcel */
export const degradado = (host, claro) => capa(host, 'degradado', () => h(Grainient, { colors: claro && !oscuro() ? ['#f4f8ff', '#d5e4ff', '#a9ccff', '#c9f0ff'] : oscuro() ? ['#020817', '#001a57', '#0033a0', '#0077a8'] : ['#001f66', '#0033a0', '#0058d6', '#008fc7'], angle: 60, speed: quieto ? 0 : 1.2, flow: 1, silk: .3, softness: 1, grainAmount: .035, grainAnimated: false, dpr: .75, clickSwirl: true }), { fondo: true });
