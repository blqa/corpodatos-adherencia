// Lo que comparten los cursos nuevos: menú, temas y examen de una pregunta a la vez.
// CURSO({ clave, temas: [[id, nombre, icono]], hojas: { id: () => html }, preguntas: [[pregunta, [opciones], correcta, por qué]], pasa })
// El avance se guarda en este navegador con el nombre de "clave"; no se manda nada. Cada hoja deja abierto su <div class="cu-cont">; aquí se cierra.
window.CURSO = ({ clave, temas, hojas, preguntas: Q, pasa }) => {
    const $ = (i) => document.getElementById(i), n = Q.length; let r = [], aqui = temas[0][0], viendo = 0;
    try { const g = JSON.parse(localStorage.getItem(clave)); if (g && Array.isArray(g.r)) r = g.r.slice(0, n); } catch (e) {}
    const guardar = () => { try { localStorage.setItem(clave, JSON.stringify({ r })); } catch (e) {} };
    const examen = () => {
        const b = r.filter((x, i) => x === Q[i][2]).length, raya = `<div class="av" aria-hidden="true">${Q.map((q, i) => `<i class="${i < r.length ? (r[i] === q[2] ? 'bien' : 'mal') : i === viendo ? 'hoy' : ''}"></i>`).join('')}</div>`;
        if (viendo >= n) { const mal = Q.filter((q, i) => r[i] !== q[2]), ok = b >= pasa; return `<div class="campo" data-e="${ok ? 'ok' : 'warn'}"><h2 class="num">${b} de ${n}</h2><p><b>${ok ? 'Aprobado.' : 'Todavía no.'}</b> ${ok ? 'Enséñale esta pantalla a tu supervisor.' : `Se pasa con ${pasa}. Repasa lo de abajo y vuelve a intentarlo.`}</p>${raya}</div><div class="cu-cont">${mal.length ? `<div class="ex"><section class="sec"><h3>Lo que fallaste</h3><ul class="falla">${mal.map((q) => `<li><b>${q[0]}</b>${q[1][q[2]]} ${q[3]}</li>`).join('')}</ul></section></div>` : ''}<div class="ex"><button type="button" class="bt bt-1" id="otra">Hacer el examen de nuevo</button></div>`; }
        const q = Q[viendo], x = r[viendo], h = x !== undefined;
        return `<div class="campo"><h2 class="num">${viendo + 1} de ${n}</h2><p>Se pasa con ${pasa}. Contesta con calma: no hay tiempo límite.</p>${raya}</div><div class="cu-cont"><div class="ex"><h3>${q[0]}</h3><div class="ex-o">${q[1].map((o, j) => `<button type="button" data-o="${j}" ${h ? 'disabled' : ''} class="${h && j === q[2] ? 'b' : h && j === x ? 'm' : ''}"><span>${o}</span>${h && j === q[2] ? '<small>Correcta</small>' : h && j === x ? '<small>Elegiste esta</small>' : ''}</button>`).join('')}</div>${h ? `<div class="ex-r" role="status"><p><b>${x === q[2] ? 'Bien.' : 'No era esa.'}</b> ${q[3]}</p><button type="button" class="bt bt-1" id="sigue">${viendo === n - 1 ? 'Ver mi resultado' : 'Siguiente pregunta'}</button></div>` : ''}</div>`;
    };
    const T = [...temas, ['examen', 'Examen', 'ph-exam']], H = { ...hojas, examen };
    $('menu').innerHTML = T.map((t) => `<a href="#${t[0]}"><i class="ph-bold ${t[2]}"></i><span>${t[1]}</span></a>`).join('');
    const pintar = () => { const i = T.findIndex((t) => t[0] === aqui), s = T[i + 1]; $('hoja').innerHTML = H[aqui]() + (s ? `<p class="sig"><a class="bt bt-1" href="#${s[0]}">Sigue: ${s[1]}<i class="ph-bold ph-arrow-right"></i></a></p>` : '') + '</div>'; $('titulo').textContent = T[i][1]; };
    const ir = () => {
        const h = location.hash.slice(1); aqui = H[h] ? h : T[0][0]; if (aqui === 'examen') viendo = r.length;
        document.querySelectorAll('#menu a').forEach((a) => { if (a.hash !== '#' + aqui) return a.removeAttribute('aria-current'); a.setAttribute('aria-current', 'page'); const m = $('menu'); m.scrollLeft = a.offsetLeft - m.offsetLeft - (m.clientWidth - a.offsetWidth) / 2; });
        pintar(); window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', ir);
    $('hoja').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.o) { r[viendo] = +b.dataset.o; guardar(); pintar(); $('sigue').focus({ preventScroll: true }); $('sigue').scrollIntoView({ block: 'nearest' }); }
        else if (b.id === 'sigue') { viendo++; pintar(); window.scrollTo(0, 0); $('hoja').focus({ preventScroll: true }); }
        else if (b.id === 'otra') { r = []; viendo = 0; guardar(); pintar(); window.scrollTo(0, 0); }
    });
    ir();
};
