// Las piezas de React Bits (reactbits.dev) ya con los colores y la letra de OMT.
import { h, render, vivo, oscuro, fino, color, quieto, capa, pasarMouse, texto, angosta } from './nucleo.js';
import ClickSpark from 'rb/Animations/ClickSpark/ClickSpark.jsx';
import StarBorder from 'rb/Animations/StarBorder/StarBorder.jsx';
import GlareHover from 'rb/Animations/GlareHover/GlareHover.jsx';
import SpotlightCard from 'rb/Components/SpotlightCard/SpotlightCard.jsx';
import VariableProximity from 'rb/TextAnimations/VariableProximity/VariableProximity.jsx';
import ShinyText from 'rb/TextAnimations/ShinyText/ShinyText.jsx';

const LLENA = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
const PALETA = ['#6d28d9', '#dd4b08', '#0369a1', '#047857', '#e11d48', '#d98a00'], PALETA_O = ['#b39bff', '#fb923c', '#5cc3f9', '#34d399', '#fb7185', '#fbbf24'];
export const paleta = () => oscuro() ? PALETA_O : PALETA;

// ---------- ClickSpark: chispitas donde picas ----------
let chispa = null, chispaCfg = {};
const pintarChispa = (o = {}) => { if (!chispa) return; chispaCfg = o; render(h(ClickSpark, { ref: (r) => { chispa.api = r; }, sparkColor: paleta(), sparkCount: 10, sparkRadius: 34, sparkSize: 13, sparkWidth: 3, duration: 520, randomness: .5, ...o }), chispa); };
export function chispas() {
    chispa = document.createElement('div'); chispa.className = 'rb-chispas'; chispa.setAttribute('aria-hidden', 'true'); document.body.append(chispa); pintarChispa();
    addEventListener('pointerdown', (e) => {
        if (!vivo() || e.button > 0 || !e.target.closest) return;
        if (!e.target.closest('a, button, summary, label, select, input[type=checkbox], [role=button], .pa-fila')) return; // solo en lo que se pica, no al escribir ni al leer
        pintarChispa(); chispa.api?.spark(e.clientX, e.clientY);
    }, { passive: true, capture: true });
}
/** Lluvia de estrellas para festejar */
export function fiesta(el) {
    if (!vivo() || !chispa) return; const r = el.getBoundingClientRect();
    for (let i = 0; i < 9; i++) setTimeout(() => { pintarChispa({ shape: i % 2 ? 'star' : 'streak', sparkCount: 18, sparkRadius: 130, sparkSize: 20, duration: 1100, gravity: .5, easing: 'ease-out' }); chispa.api?.spark(r.left + r.width * (.1 + Math.random() * .8), r.top + r.height * (.15 + Math.random() * .6)); }, i * 170);
}

// ---------- StarBorder: una luz le da la vuelta al botón ----------
export function estrella(el, o = {}) {
    const radio = () => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12;
    capa(el, 'estrella', () => h(StarBorder, { as: 'span', color: o.color?.() || (oscuro() ? '#7c3aed' : '#ffffff'), trailColor: o.estela?.() || (oscuro() ? '#0369a1' : '#7dd3fc'), backgroundColor: 'transparent', borderColor: 'transparent', radius: radio(), thickness: 2.5, duration: 4.5, trailLength: .38, glow: .8, stars: 1, style: { ...LLENA, padding: 0 }, ...o.mas }));
    pasarMouse(el, '.star-border');
}
// ---------- GlareHover: un brillo cruza al pasar el mouse ----------
export function brillo(el, o = {}) {
    if (!fino) return; capa(el, 'brillo', () => h(GlareHover, { width: '100%', height: '100%', borderRadius: getComputedStyle(el).borderRadius, glareColor: o.color?.() || '#ffffff', glareOpacity: o.fuerza || .45, glareSize: 38, transitionDuration: 700, blendMode: o.mezcla || 'normal', style: LLENA })); pasarMouse(el, '.glare-hover');
}

// ---------- VariableProximity: las letras se aprietan cuando se acerca el mouse (la letra Archivo sí cambia de ancho y de grueso) ----------
export function proximidad(el, o = {}) {
    if (!el || (!fino && !o.ola)) return; const c = getComputedStyle(el), g = parseFloat(c.fontWeight) || 700, a = parseFloat(c.fontStretch) || 100, archivo = /archivo/i.test(c.fontFamily);
    if (!archivo && !o.siempre) return;
    texto(el, (t) => h(VariableProximity, { label: t, containerRef: { current: el }, style: { fontFamily: 'inherit' }, fromFontVariationSettings: `'wght' ${g}, 'wdth' ${a}`, toFontVariationSettings: `'wght' ${o.g || 250}, 'wdth' ${o.a || 68}`, radius: o.radio || Math.max(70, parseFloat(c.fontSize) * 2.1), falloff: 'gaussian', smoothing: .16, lift: o.sube || 0, idleWave: !!o.ola }));
}
// ---------- ShinyText: un reflejo cruza el texto ----------
export function reluce(el, o = {}) { if (!el) return; const c = o.color || getComputedStyle(el).color; texto(el, (t) => h(ShinyText, { text: t, color: c, shineColor: o.luz || '#7dd3fc', speed: 3, delay: 5, shineWidth: 30, softness: .9 })); }

// ---------- Magnet y Dock, adaptados: usan «translate» y «scale» sueltos para no pelearse con las animaciones que ya había ----------
const IMANES = new Set(), DOCKS = new Set(); let raton = null, corre = 0;
export function iman(el, fuerza = 5, cerca = 60) { if (fino) IMANES.add({ el, fuerza, cerca, x: 0, y: 0, vx: 0, vy: 0 }); }
export function dock(caja, sel, mas = .34) { if (fino && caja) DOCKS.add({ caja, sel, mas, s: new Map() }); }
function paso() {
    corre = 0; let sigue = false; const on = vivo() && raton;
    IMANES.forEach((m) => {
        if (!m.el.isConnected) return IMANES.delete(m);
        const r = m.el.getBoundingClientRect(); let tx = 0, ty = 0;
        if (on && r.width) { const dx = raton.x - (r.left + r.width / 2) + m.x, dy = raton.y - (r.top + r.height / 2) + m.y, f = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2)); if (f < m.cerca) { const q = 1 - f / m.cerca; tx = dx / m.fuerza * q; ty = dy / m.fuerza * q; } }
        m.vx = (m.vx + (tx - m.x) * .13) * .74; m.vy = (m.vy + (ty - m.y) * .13) * .74; m.x += m.vx; m.y += m.vy;
        const vive = Math.abs(m.vx) + Math.abs(m.vy) + Math.abs(tx - m.x) + Math.abs(ty - m.y) > .05; if (!vive) { m.x = tx; m.y = ty; } sigue = sigue || vive;
        const v = m.x || m.y ? `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px` : ''; if (m.v !== v) { m.v = v; m.el.style.translate = v; }
    });
    DOCKS.forEach((k) => {
        const R = k.caja.getBoundingClientRect(); const dentro = on && raton.y > R.top - 30 && raton.y < R.bottom + 30;
        k.caja.querySelectorAll(k.sel).forEach((b) => {
            const s = k.s.get(b) || 1, w = b.offsetWidth; let q = 1; if (dentro && w) { const r = b.getBoundingClientRect(), d = Math.abs(raton.x - (r.left + r.width / 2)) / 92; if (d < 1) q = 1 + k.mas * (1 + Math.cos(d * Math.PI)) / 2; }
            const n = Math.abs(q - s) < .003 ? q : s + (q - s) * .22; if (n !== s) sigue = true; k.s.set(b, n); const v = n === 1 ? '' : n.toFixed(3); if (b.__s !== v) { b.__s = v; b.style.scale = v; }
        });
    });
    if (sigue) seguir();
}
const seguir = () => { if (!corre && (IMANES.size || DOCKS.size)) corre = requestAnimationFrame(paso); };
if (fino) { addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; raton = { x: e.clientX, y: e.clientY }; seguir(); }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { raton = null; seguir(); }); }

// ---------- SpotlightCard: una sola luz que se pone encima de la tarjeta donde estás. No toca lo que la página dibuja cada segundo ----------
export function luz(sel, tono) {
    if (!fino) return; const caja = document.createElement('div'); caja.className = 'rb-luz'; caja.setAttribute('aria-hidden', 'true'); document.body.append(caja); let el = null, prend = 0;
    const poner = () => { if (!el?.isConnected) { el = null; caja.style.opacity = 0; return; } const r = el.getBoundingClientRect(), c = getComputedStyle(el); caja.style.transform = `translate(${r.left}px, ${r.top}px)`; caja.style.width = r.width + 'px'; caja.style.height = r.height + 'px'; caja.style.borderRadius = c.borderRadius === '0px' ? '10px' : c.borderRadius; };
    addEventListener('pointermove', (e) => {
        const n = vivo() && e.pointerType !== 'touch' && e.target.closest ? e.target.closest(sel) : null; if (n === el) return; el = n; clearTimeout(prend);
        if (!el) { caja.style.opacity = 0; return; }
        const claro = !oscuro() && !el.closest('.sidebar, .cu-lado, .barra-telcel');
        render(h(SpotlightCard, { theme: claro ? 'light' : 'dark', spotlightColor: tono?.(el) || (claro ? '#6d28d9' : '#a5b4fc'), intensity: claro ? .13 : .2, spotlightSize: 300, borderGlow: .9, proximity: 40, style: { ...LLENA, padding: 0, borderRadius: 'inherit', background: 'none', '--spotlight-card-surface': 'transparent', '--spotlight-card-border': 'transparent', '--spotlight-card-shadow': 'none' } }), caja);
        poner(); caja.style.opacity = 1;
    }, { passive: true });
    addEventListener('scroll', () => el && poner(), { passive: true, capture: true }); addEventListener('resize', () => el && poner());
}

// ---------- AnimatedContent, adaptado: cada bloque sube a su lugar cuando llegas a él ----------
export function alLlegar(el, i = 0) {
    if (!vivo()) return; const io = new IntersectionObserver((E) => E.forEach((e) => {
        if (!e.isIntersecting) return; io.disconnect(); if (!vivo()) return;
        el.animate([{ opacity: 0, translate: '0 34px', filter: 'blur(7px)' }, { opacity: 1, translate: '0 0', filter: 'blur(0)' }], { duration: 750, delay: Math.min(i, 8) * 65, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' });
    }), { rootMargin: '0px 0px -4% 0px' }); io.observe(el);
}
export { quieto, color, LLENA, angosta };
