import { h, render, vivo } from './nucleo.js';
import LatticeLoader from 'rb/Micro/LatticeLoader/LatticeLoader.jsx';
/** Cuadritos mientras abre el chat, en lugar del circulito */
export function espera(el) { if (!vivo() || !el.isConnected) return; el.textContent = ''; const c = document.createElement('div'); el.append(c); render(h(LatticeLoader, { label: 'Abriendo el chat', color: 'currentColor', cellSize: 7, gap: 3, fontSize: 14, showTimer: false }), c); }
