// =====================================================================
// Página del asesor: el aviso de que le ajustaron un tiempo
// Se queda a la vista hasta que le pica a "Entendido". Los que ya vio se recuerdan en este aparato.
// =====================================================================
import { esc } from "./cel.js?v=20261231t";
import { YA } from "./ajustes.js?v=20270101seg";

const DIAS = 7; // lo de hace más de una semana ya no se avisa: está en Auditoría
export function crearAvisoAjustes({ id, alLlegar = () => {} }) {
    const clave = 'ajustesVistos:' + id; let vistos = [], caja = null, lista = [], primera = true, dichos = new Set();
    try { vistos = JSON.parse(localStorage.getItem(clave)) || []; } catch (e) {}
    const faltan = () => lista.filter(a => !vistos.includes(a.id));
    function entendido() {
        vistos = [...vistos, ...faltan().map(a => a.id)].slice(-120); try { localStorage.setItem(clave, JSON.stringify(vistos)); } catch (e) {} pintar();
    }
    function pintar() {
        const L = faltan(); if (!L.length) { caja?.remove(); caja = null; return; }
        if (!caja) { caja = document.createElement('section'); caja.className = 'aj-aviso'; caja.setAttribute('role', 'status'); caja.setAttribute('aria-label', 'Te ajustaron un tiempo'); caja.addEventListener('click', (e) => { if (e.target.closest('button')) entendido(); }); document.body.append(caja); }
        const ver = L.slice(0, 3), mas = L.length - ver.length;
        const h = `<i class="ph-fill ph-clock-clockwise"></i><div>${ver.map(a => `<p><b>${esc(a.titulo)}</b>${esc(a.texto)}</p>`).join('')}<small>${mas ? `Y ${mas} más, en Tu día. ` : ''}${YA}</small></div><button type="button">Entendido</button>`;
        if (caja.__h !== h) { caja.__h = h; caja.innerHTML = h; }
    }
    return {
        /** Todos sus ajustes, lo último primero */
        poner(L) {
            const desde = Date.now() - DIAS * 86400000; lista = L.filter(a => a.fin > desde && a.titulo && a.aviso_para); pintar();
            const nuevos = faltan().filter(a => !dichos.has(a.id)); nuevos.forEach(a => dichos.add(a.id)); if (!primera && nuevos.length) alLlegar(nuevos[0]); primera = false;
        }
    };
}
