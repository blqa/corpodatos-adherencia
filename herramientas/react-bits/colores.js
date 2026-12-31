import { h, texto, oscuro } from './nucleo.js';
import GradientText from 'rb/TextAnimations/GradientText/GradientText.jsx';
/** Título con los azules de Telcel en movimiento */
export const colores = (el) => texto(el, (t) => h(GradientText, { colors: oscuro() ? ['#9dbbff', '#5cc3f9', '#e0ecff', '#9dbbff'] : ['#0033a0', '#0077d4', '#001f66', '#0033a0'], animationSpeed: 9, glow: 0 }, t));
