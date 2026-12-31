import { h, render, vivo } from './nucleo.js';
import CurvedLoop from 'rb/TextAnimations/CurvedLoop/CurvedLoop.jsx';
/** Cinta de texto que corre en curva debajo del encabezado. Se puede arrastrar */
export function cinta(el, txt) { if (!vivo()) return; const c = document.createElement('div'); c.className = 'rb-cinta'; c.setAttribute('aria-hidden', 'true'); el.after(c); render(h(CurvedLoop, { marqueeText: txt, speed: 1.1, curveAmount: 90, fontSize: 74, fontWeight: 800, color: 'var(--brand)', edgeFade: .12, interactive: true }), c); }
