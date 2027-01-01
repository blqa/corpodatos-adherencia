// =====================================================================
// VISTA DE TELÉFONO · piezas que usan todas las páginas
// En computadora no hace nada: todo pregunta primero por esCel().
// Los estilos están en cel.css, que solo se carga en pantallas chicas.
// =====================================================================
export const mq = matchMedia('(max-width: 767px)');
export const esCel = () => mq.matches;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const iniciales = (t) => (t || '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() || '--';
export const quieto = () => document.documentElement.classList.contains('fx-off') || (matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('fx-force'));
export const vibrar = (ms = 7) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const guardado = {
    leer: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    poner: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
};

// ---------- Color de la barra de hora y batería ----------
const rgb = (c) => { c = c.trim(); if (c[0] === '#') { const n = c.length === 4 ? c.replace(/[0-9a-f]/gi, x => x + x) : c; return [1, 3, 5].map(i => parseInt(n.slice(i, i + 2), 16)); } return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
/** Mezcla un color de ui.css ("--bath") con el fondo de la página */
export function colorBarra(tono, p = 0) {
    const m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    const s = getComputedStyle(document.documentElement), a = rgb(s.getPropertyValue('--bg')), b = tono ? rgb(s.getPropertyValue(tono)) : a;
    const v = `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * p)).join(', ')})`; if (m.content !== v) m.content = v;
}

// ---------- Barra de abajo ----------
export const SECCIONES_ASESOR = [
    { id: 'ahora', t: 'Ahora', icono: 'ph-timer', href: 'index.html' },
    { id: 'dia', t: 'Mi día', icono: 'ph-path', href: 'index.html#dia' },
    { id: 'equipo', t: 'Equipo', icono: 'ph-users-three', href: 'index.html#equipo' },
    { id: 'chat', t: 'Chat', icono: 'ph-chats-circle', href: 'index.html#chat' },
    { id: 'documento', t: 'Documento', icono: 'ph-book-open-text', href: 'documento.html' }
];
export const SECCIONES_SUPER = (raiz = '') => [
    { id: 'monitor', t: 'Monitor', icono: 'ph-broadcast', href: raiz + 'dash.html' },
    { id: 'resumen', t: 'Resumen', icono: 'ph-calendar-check', href: raiz + 'resumen.html' },
    { id: 'personal', t: 'Personal', icono: 'ph-users', href: raiz + 'agentes.html' },
    { id: 'auditoria', t: 'Auditoría', icono: 'ph-scroll', href: raiz + 'logs.html' },
    { id: 'documento', t: 'Documento', icono: 'ph-book-open-text', href: raiz + '../documento.html?panel=1' },
    { id: 'operaciones', t: 'Operaciones', icono: 'ph-chart-bar', href: raiz + '../operaciones/' }
];
/** alTocar(id) devuelve true si la página se encarga (así no navega) */
export function barra({ items, activo, alTocar = () => false }) {
    const n = document.createElement('nav');
    n.className = 'cel-barra'; n.setAttribute('aria-label', 'Secciones'); n.style.setProperty('--n', items.length);
    n.innerHTML = '<span class="cel-marca" aria-hidden="true"></span>' + items.map(i => `<a href="${i.href}" data-id="${i.id}"><i class="ph-bold ${i.icono}"></i><span>${i.t}</span></a>`).join('');
    document.body.append(n);
    const velo = document.createElement('div'); velo.className = 'cel-velo'; document.body.append(velo);
    const poner = (id) => {
        n.style.setProperty('--i', Math.max(0, items.findIndex(i => i.id === id)));
        n.querySelectorAll('a').forEach(a => {
            const si = a.dataset.id === id, ic = items.find(i => i.id === a.dataset.id).icono;
            if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
            a.firstElementChild.className = `${si ? 'ph-fill' : 'ph-bold'} ${ic}`;
        });
    };
    n.addEventListener('click', (e) => {
        const a = e.target.closest('a'); if (!a) return;
        vibrar(); if (alTocar(a.dataset.id)) e.preventDefault();
    });
    poner(activo);
    return {
        el: n, poner,
        // El texto de una sección puede cambiar (por ejemplo, la cuenta regresiva mientras estás en pausa)
        texto(id, t, estado = '') { const a = n.querySelector(`[data-id="${id}"]`), s = a.lastElementChild; if (s.textContent !== t) s.textContent = t; if (a.dataset.e !== estado) a.dataset.e = estado; },
        ver(v) { n.hidden = velo.hidden = !v; },
        quitar() { n.remove(); velo.remove(); }
    };
}

// ---------- Hoja que sube desde abajo ----------
export function hoja({ titulo = '', sub = '', html = '', clase = '', alCerrar } = {}) {
    const d = document.createElement('dialog'); d.className = `cel-hoja ${clase}`;
    d.innerHTML = `<div class="cel-hoja-panel" tabindex="-1" autofocus><div class="cel-hoja-cab"><span class="cel-asa" aria-hidden="true"></span>
        <div class="flex items-start gap-3"><div class="min-w-0 flex-1"><h2 class="cel-hoja-t"></h2><p class="cel-hoja-s"></p></div>
        <button type="button" class="cel-boton" data-cerrar aria-label="Cerrar"><i class="ph-bold ph-x"></i></button></div></div>
        <div class="cel-hoja-cuerpo">${html}</div></div>`;
    const panel = d.firstElementChild, cab = d.querySelector('.cel-hoja-cab');
    const poner = (t, s) => { d.querySelector('.cel-hoja-t').textContent = t; const p = d.querySelector('.cel-hoja-s'); p.textContent = s || ''; p.hidden = !s; };
    poner(titulo, sub);
    document.body.append(d); document.documentElement.classList.add('cel-tranca'); d.showModal();
    let yendo = false;
    const cerrar = () => {
        if (yendo) return; yendo = true; d.classList.add('sale');
        setTimeout(() => { d.close(); d.remove(); if (!document.querySelector('.cel-hoja')) document.documentElement.classList.remove('cel-tranca'); alCerrar && alCerrar(); }, quieto() ? 0 : 230);
    };
    d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-cerrar]')) cerrar(); });
    // Se cierra jalándola hacia abajo
    let y0 = null, dy = 0;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; y0 = e.clientY; dy = 0; cab.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
    cab.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = `translateY(${dy}px)`; });
    const soltar = () => { if (y0 === null) return; y0 = null; panel.style.transition = ''; if (dy > 90) cerrar(); else panel.style.transform = ''; };
    cab.addEventListener('pointerup', soltar); cab.addEventListener('pointercancel', soltar);
    return { el: d, cuerpo: d.querySelector('.cel-hoja-cuerpo'), poner, cerrar };
}

// ---------- Deslizar de lado para cambiar de sección ----------
export function deslizar(el, alLado) {
    let x0 = 0, y0 = 0, t0 = 0, ok = false;
    el.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        // En la orilla manda el gesto de "atrás" del teléfono; dentro de algo que se desliza, eso
        ok = e.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 && !e.target.closest('[data-fijo], input, select, .overflow-x-auto');
        x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
        if (!ok) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - t0 < 600) alLado(dx < 0 ? 1 : -1);
    }, { passive: true });
}

// ---------- Mantener la pantalla encendida durante la pausa ----------
export const pantalla = {
    puede: 'wakeLock' in navigator, quiere: guardado.leer('celPantalla') === '1', candado: null,
    async pedir() { if (!this.puede || this.candado || document.hidden) return; try { this.candado = await navigator.wakeLock.request('screen'); this.candado.addEventListener('release', () => { this.candado = null; }); } catch (e) {} },
    soltar() { if (this.candado) { const c = this.candado; this.candado = null; c.release().catch(() => {}); } },
    cambiar() { this.quiere = !this.quiere; guardado.poner('celPantalla', this.quiere ? '1' : '0'); return this.quiere; }
};

// ---------- Ponerla en el inicio del teléfono como app ----------
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
export const ofrecerInstalar = () => esCel() && !instalada() && guardado.leer('celInstalar') !== 'no';
export const noInstalar = () => guardado.poner('celInstalar', 'no');
export function guiaInstalar() {
    const pedir = window.__instalar; // lo guarda theme.js cuando Android ofrece instalarla
    const paso = (n, icono, t) => `<li class="cel-paso"><b>${n}</b><span class="min-w-0 flex-1">${t}</span><i class="ph-bold ${icono}"></i></li>`;
    const h = hoja({
        titulo: 'Ponla en tu inicio', sub: 'Se abre como app, sin la barra del navegador. No ocupa espacio.',
        html: pedir ? '<button type="button" class="btn btn-primary btn-lg w-full" data-instalar><i class="ph-bold ph-download-simple"></i> Instalar</button>'
            : `<ol class="flex flex-col gap-2">${iOS
                ? paso(1, 'ph-export', 'Toca <b>Compartir</b>. Si no lo ves, toca antes los tres puntos.') + paso(2, 'ph-plus-square', 'Elige <b>Agregar a inicio</b>.') + paso(3, 'ph-check', 'Toca <b>Agregar</b>. La primera vez te pide tu ID.')
                : paso(1, 'ph-dots-three-vertical', 'Toca los <b>tres puntos</b> del navegador.') + paso(2, 'ph-plus-square', 'Elige <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.')}</ol>`
    });
    const b = h.cuerpo.querySelector('[data-instalar]');
    if (b) b.addEventListener('click', async () => { h.cerrar(); pedir.prompt(); const r = await pedir.userChoice.catch(() => null); if (r && r.outcome === 'accepted') window.__instalar = null; });
}
