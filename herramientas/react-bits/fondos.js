// Fondos de React Bits (WebGL). Van a 30 cuadros por segundo y con media resolución; se detienen si nadie mueve el mouse.
import { h, capa, oscuro, color, quieto } from './nucleo.js';
import Silk from 'rb/Backgrounds/Silk/Silk.jsx';
import Waves from 'rb/Backgrounds/Waves/Waves.jsx';
import Threads from 'rb/Backgrounds/Threads/Threads.jsx';

/** Seda del mismo color que ya tenía ese lugar */
export const seda = (host, de, o = {}) => capa(host, 'seda', () => h(Silk, { color: color(de, host), sheenColor: '#ffffff', lightMode: !oscuro(), speed: 4, scale: o.escala || .72, rotation: o.giro ?? .35, noiseIntensity: 0, ripple: .35, wave: .8, depth: o.hondo ?? .35, sheen: o.luz ?? .4, glow: 0, dpr: .6, paused: quieto, intro: true, style: { opacity: o.op ?? .6 } }), { fondo: true, clase: o.clase || '' });
/** Rayas que se abren con el mouse: la rayita de la marca, en grande */
export const olas = (host, o = {}) => capa(host, 'olas', () => h(Waves, { lineColor: color(o.color || 'var(--tinta)', host), accentColor: o.acento?.() || (oscuro() ? '#b39bff' : '#6d28d9'), spacing: o.espacio || 13, lineWidth: o.grueso || 1.5, amplitude: 30, twist: 1, speed: .9, mouseRadius: 190, mouseStrength: 1.2, opacity: o.op ?? .34, rotation: o.giro || 0, dpr: 1, paused: quieto }), { fondo: true, clase: o.clase || 'rb-derecha' });
/** Hilos blancos en el menú negro */
export const hilos = (host, o = {}) => capa(host, 'hilos', () => h(Threads, { color: [1, 1, 1], accentColor: o.acento || [.55, .45, 1], amplitude: 1.5, distance: .3, enableMouseInteraction: true, lineCount: 36, thickness: .7, speed: .5, angle: 62, opacity: o.op ?? .42, paused: quieto }), { fondo: true, clase: 'rb-abajo' });
