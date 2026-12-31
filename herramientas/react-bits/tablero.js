import { h, texto } from './nucleo.js';
import SplitFlapText from 'rb/TextAnimations/SplitFlapText/SplitFlapText.jsx';
/** Tu calificación, como tablero de aeropuerto */
export const tablero = (el) => { const t = parseFloat(getComputedStyle(el).fontSize) || 60; texto(el, (x) => h(SplitFlapText, { text: x.toUpperCase(), words: [x.toUpperCase()], loop: false, padTo: 0, fontSize: Math.round(t * .8), tileColor: '#0b0d0d', textColor: '#ffffff', tileRadius: 10, gap: 5, flipsPerChar: 10, stagger: .09 })); };
