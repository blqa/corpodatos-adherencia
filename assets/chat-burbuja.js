// =====================================================================
// La burbuja del chat (abajo a la derecha) para las páginas de omt.godsplan.dev
//   <script src="assets/chat-burbuja.js" data-modo="asesor" defer></script>   → página del asesor (sale cuando ya puso su ID)
//   <script src="../assets/chat-burbuja.js" defer></script>                   → páginas del supervisor
// Adentro va el chat (chat/?embed=1) en un marco que se carga desde el principio,
// para que avise con un sonido bajito y un numerito cuando llega algo, aunque la burbuja esté cerrada.
// La extensión de Chrome trae su propia burbuja igual a esta (extension/chat.js).
// =====================================================================
(function () {
    if (window.top !== window || window.OMTChat) return;
    const S = document.currentScript, MODO = S?.dataset.modo || 'super';
    const URL_CHAT = new URL('../chat/', S.src).href;
    // Para probar la burbuja sin Firebase: agrega ?chatdemo=1 (o ?chatdemo=ID) a la dirección de la página
    const PD = new URLSearchParams(location.search).get('chatdemo'), DEMO = PD === null ? '' : '&demo=1' + (PD && PD !== '1' ? '&como=' + encodeURIComponent(PD) : '');
    const idAsesor = () => { try { return JSON.parse(localStorage.getItem('asesorDashboard'))?.id || ''; } catch (e) { return ''; } };
    const ICO = {
        chat: 'M216,48H40A16,16,0,0,0,24,64V224a15.85,15.85,0,0,0,9.24,14.5A16.13,16.13,0,0,0,40,240a15.89,15.89,0,0,0,10.25-3.78.69.69,0,0,0,.13-.11L82.5,208H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48ZM216,192H82.5a16,16,0,0,0-10.3,3.75l-.12.11L40,224V64H216Z',
        x: 'M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z',
        megafono: 'M248,120a48.05,48.05,0,0,0-48-48H160.2c-2.91-.17-53.62-3.74-101.91-44.24A16,16,0,0,0,32,40V200a16,16,0,0,0,26.29,12.25c37.77-31.68,77-40.76,93.71-43.3v31.72A16,16,0,0,0,159.12,214l11,7.33A16,16,0,0,0,194.5,212l11.77-44.36A48.07,48.07,0,0,0,248,120ZM48,199.93V40h0c42.81,35.91,86.63,45,104,47.24v65.48C134.65,155,90.84,164.07,48,199.93Zm131,8,0,.11-11-7.33V168h21.6ZM200,152H168V88h32a32,32,0,1,1,0,64Z'
    };
    const svg = (n) => `<svg viewBox="0 0 256 256" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
    const CSS = `:host{all:initial;position:fixed;z-index:2147483000;inset:auto;font-family:'Archivo',ui-sans-serif,system-ui,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased}
        *{box-sizing:border-box} button{font:inherit;border:0;cursor:pointer;margin:0;padding:0}
        .bola{position:fixed;right:20px;bottom:var(--abajo,20px);width:56px;height:56px;border-radius:50%;background:#0b0d0d;color:#fff;display:grid;place-items:center;
            box-shadow:0 2px 4px rgb(0 0 0 / .18),0 12px 28px -8px rgb(0 0 0 / .45);transition:transform .2s cubic-bezier(.2,.8,.2,1),bottom .25s}
        .bola:hover{transform:scale(1.06)} .bola:active{transform:scale(.96)} .bola svg{width:25px;height:25px;fill:currentColor}
        .bola:focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
        .num{position:absolute;top:-3px;right:-3px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#d3123a;color:#fff;font-size:12px;font-weight:700;display:grid;place-items:center;border:2px solid #fff}
        .num.pto{min-width:14px;width:14px;height:14px;padding:0;top:2px;right:2px}
        .bola.late{animation:late 1.2s ease 2}
        @keyframes late{0%,100%{transform:scale(1)}30%{transform:scale(1.14)}60%{transform:scale(.97)}}
        .caja{position:fixed;right:20px;bottom:calc(var(--abajo,20px) + 68px);width:400px;height:min(640px,calc(100vh - var(--abajo,20px) - 100px));border-radius:18px;overflow:hidden;background:#fff;
            box-shadow:0 2px 6px rgb(0 0 0 / .12),0 30px 70px -20px rgb(0 0 0 / .5);transform-origin:bottom right;transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1),visibility 0s .22s;
            opacity:0;transform:translateY(10px) scale(.97);visibility:hidden;pointer-events:none}
        .caja.grande{width:min(980px,calc(100vw - 40px));height:min(720px,calc(100vh - var(--abajo,20px) - 100px))}
        :host(.sinbola) .bola{display:none} :host(.sinbola) .aviso{bottom:calc(var(--abajo,20px) + 8px)}
        .caja.on{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1)}
        iframe{width:100%;height:100%;border:0;display:block;background:#fff}
        .aviso{position:fixed;right:20px;bottom:calc(var(--abajo,20px) + 68px);width:300px;display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:14px;background:#0b0d0d;color:#fff;
            box-shadow:0 18px 40px -12px rgb(0 0 0 / .5);text-align:left;font-size:13px;line-height:1.35;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .25s;pointer-events:none}
        .aviso.on{opacity:1;transform:none;pointer-events:auto}
        .aviso img,.aviso .ic{width:30px;height:30px;border-radius:50%;flex:none;object-fit:cover;background:#2b2f2f;display:grid;place-items:center}
        .aviso>div{flex:1;min-width:0} .aviso .ic svg{width:16px;height:16px;fill:#fff} .aviso b{display:block;font-size:13px;margin-bottom:1px} .aviso div span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#d6dbdb}
        @media (max-width:767px){.caja{inset:0;width:auto;height:auto;border-radius:0}.caja.on~.bola{display:none}.aviso{left:12px;right:12px;width:auto}}
        @media (prefers-reduced-motion:reduce){.bola,.caja,.aviso{transition:none}.bola.late{animation:none}}`;

    let host, raiz, marco, caja, bola, num, aviso, abierto = false, idActual = null, sinLeer = 0, entrar = false, tAviso;
    function sonar() {
        try {
            const C = sonar.c || (sonar.c = new (window.AudioContext || window.webkitAudioContext)()), t = C.currentTime + .01; if (C.state === 'suspended') C.resume();
            [[880, 0], [1318.5, .1]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .28); o.connect(g).connect(C.destination); o.start(t + d); o.stop(t + d + .32); });
        } catch (e) {}
    }
    const decir = (m) => { try { marco?.contentWindow?.postMessage({ omtChat: 1, ...m }, location.origin); } catch (e) {} };
    // En el teléfono, si la barra de abajo trae "Chat", el numerito va ahí y la bola no se ve
    const enBarra = () => innerWidth < 768 && document.querySelector('.cel-barra a[data-id="chat"]');
    function pintarNum() {
        const b = enBarra(); raiz?.host.classList.toggle('sinbola', !!b); if (b) { if (sinLeer) b.dataset.n = sinLeer > 99 ? '99+' : sinLeer; else delete b.dataset.n; }
        num.hidden = !sinLeer && !entrar; num.classList.toggle('pto', !sinLeer && entrar); num.textContent = sinLeer ? (sinLeer > 99 ? '99+' : sinLeer) : '';
        bola.setAttribute('aria-label', sinLeer ? `Chat del equipo: ${sinLeer} sin leer` : 'Chat del equipo');
    }
    function abrir(a, o = {}) {
        abierto = true; caja.classList.toggle('grande', !!o.grande && innerWidth >= 768); caja.classList.add('on'); aviso.classList.remove('on'); bola.innerHTML = svg('x'); bola.appendChild(num); pintarNum();
        decir({ tipo: 'visible', abierto: true }); if (a) decir({ tipo: 'ir', a }); setTimeout(() => marco.focus(), 80);
    }
    function cerrar() { abierto = false; caja.classList.remove('on'); bola.innerHTML = svg('chat'); bola.appendChild(num); pintarNum(); decir({ tipo: 'visible', abierto: false }); }
    function mostrarAviso(m) {
        if (abierto) return;
        const fig = m.foto && /^data:image\//.test(m.foto) ? `<img alt="" src="${m.foto}">` : `<span class="ic">${svg(m.a === 'avisos' ? 'megafono' : 'chat')}</span>`;
        aviso.innerHTML = `${fig}<div><b></b><span></span></div>`; aviso.querySelector('b').textContent = m.titulo || 'Mensaje nuevo'; aviso.querySelector('div span').textContent = m.texto || '';
        aviso.onclick = () => abrir(m.a === 'avisos' ? 'avisos' : null);
        aviso.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove('on'), 6500);
        bola.classList.remove('late'); void bola.offsetWidth; bola.classList.add('late');
    }
    function crear(id) {
        idActual = id;
        host = document.createElement('div'); host.id = 'omt-chat'; raiz = host.attachShadow({ mode: 'open' });
        raiz.innerHTML = `<style>${CSS}</style><div class="caja" role="dialog" aria-label="Chat del equipo"><iframe title="Chat del equipo" allow="autoplay; clipboard-write"></iframe></div>
            <div class="aviso" role="status"></div><button class="bola" type="button" aria-label="Chat del equipo" title="Chat del equipo">${svg('chat')}<span class="num" hidden></span></button>`;
        caja = raiz.querySelector('.caja'); marco = raiz.querySelector('iframe'); bola = raiz.querySelector('.bola'); num = raiz.querySelector('.num'); aviso = raiz.querySelector('.aviso');
        bola.addEventListener('click', () => { abierto ? cerrar() : abrir(); });
        marco.src = URL_CHAT + '?embed=1' + (id ? '&id=' + encodeURIComponent(id) : '') + DEMO;
        if (MODO === 'asesor') host.style.display = 'none';
        document.body.appendChild(host); acomodar();
    }
    function listo(si) { if (host && MODO === 'asesor') host.style.display = si ? '' : 'none'; }
    function quitar() { host?.remove(); host = marco = null; abierto = false; sinLeer = 0; idActual = null; }
    window.addEventListener('message', (e) => {
        if (!marco || e.source !== marco.contentWindow || e.origin !== location.origin || !e.data?.omtChat) return;
        const d = e.data;
        if (d.tipo === 'estado') { sinLeer = +d.sinLeer || 0; entrar = !!d.entrar; pintarNum(); listo(!d.noListo); }
        if (d.tipo === 'nuevo') { if (d.sonar) sonar(); mostrarAviso(d); }
        if (d.tipo === 'cerrar') cerrar();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) cerrar(); });
    // En teléfono la burbuja va arriba del menú de abajo
    function acomodar() {
        if (!host) return; let abajo = 20;
        if (innerWidth < 768) { const b = [...document.querySelectorAll('.cel-barra, .mobile-nav')].find(x => x.offsetParent !== null && getComputedStyle(x).display !== 'none'); if (b) abajo = Math.max(20, innerHeight - b.getBoundingClientRect().top + 12); }
        host.style.setProperty('--abajo', abajo + 'px'); if (num) pintarNum();
    }
    addEventListener('resize', acomodar);
    // El asesor: la burbuja sale cuando ya puso su ID, y cambia si entra otra persona
    function revisar() {
        // Solo cuando ya entró con su ID y se ve su página (en la pantalla de "¿Cuál es tu ID?" no sale)
        const pagina = document.getElementById('dashboard-view'), dentro = !pagina || (!pagina.classList.contains('hidden') && getComputedStyle(pagina).display !== 'none');
        const id = MODO === 'asesor' ? (dentro ? idAsesor() : '') : '';
        if (MODO === 'asesor' && !id) { if (host) quitar(); return; }
        if (!host) crear(id); else if (id !== idActual) { idActual = id; decir({ tipo: 'id', id }); marco.src = URL_CHAT + '?embed=1&id=' + encodeURIComponent(id) + DEMO; }
        acomodar();
    }
    const empezar = () => { revisar(); setInterval(revisar, 1500); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', empezar) : empezar();
    window.OMTChat = { abrir: (a, o) => { if (!host) revisar(); host && abrir(a, o); }, cerrar: () => host && cerrar() };
    // index.html#chat (desde la barra de otra página) abre el chat
    const porDireccion = () => { if (location.hash === '#chat') { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => window.OMTChat.abrir(null, { grande: true }), 300); } };
    addEventListener('hashchange', porDireccion); setTimeout(porDireccion, 800);
})();
