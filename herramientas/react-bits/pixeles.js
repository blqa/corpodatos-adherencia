import { h, capa, oscuro, fino, pasarMouse } from './nucleo.js';
import PixelCard from 'rb/Components/PixelCard/PixelCard.jsx';
const C = ['#6d28d9', '#0369a1', '#047857'], O = ['#b39bff', '#5cc3f9', '#34d399'];
/** Pixeles que se prenden al pasar el mouse */
export function pixeles(el, tonos) {
    if (!fino) return; capa(el, 'pixeles', () => h(PixelCard, { colors: tonos && !oscuro() ? tonos : (oscuro() ? O : C), gap: 9, speed: 30, pixelSize: 2.4, opacity: .5, glow: 0, intro: false, noFocus: true, theme: oscuro() ? 'dark' : 'light', radius: 14, style: { position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'none' } }), { clase: 'rb-pix' }); pasarMouse(el, '.pixel-card');
}
