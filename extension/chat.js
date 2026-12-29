// =====================================================================
// chat.js: la burbuja del chat del equipo dentro de Touchpoint (abajo a la derecha)
// - Es la misma burbuja de omt.godsplan.dev: adentro va el chat de la página (chat/?embed=1).
// - El chat va dentro de chat-marco.html (una página de la extensión): así Touchpoint no lo bloquea
//   y lo que se dice el chat con esta burbuja va por un canal privado que Touchpoint no ve.
// - Suena bajito y pone un numerito cuando llega un mensaje o un aviso, aunque la burbuja esté cerrada.
// =====================================================================
(() => {
    if (window.top !== window) return;
    const L = chrome.storage.local, ORIGEN_EXT = chrome.runtime.getURL('').replace(/\/$/, '');
    const ICO = {
        chat: 'M216,48H40A16,16,0,0,0,24,64V224a15.85,15.85,0,0,0,9.24,14.5A16.13,16.13,0,0,0,40,240a15.89,15.89,0,0,0,10.25-3.78.69.69,0,0,0,.13-.11L82.5,208H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48ZM216,192H82.5a16,16,0,0,0-10.3,3.75l-.12.11L40,224V64H216Z',
        x: 'M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z',
        megafono: 'M248,120a48.05,48.05,0,0,0-48-48H160.2c-2.91-.17-53.62-3.74-101.91-44.24A16,16,0,0,0,32,40V200a16,16,0,0,0,26.29,12.25c37.77-31.68,77-40.76,93.71-43.3v31.72A16,16,0,0,0,159.12,214l11,7.33A16,16,0,0,0,194.5,212l11.77-44.36A48.07,48.07,0,0,0,248,120ZM48,199.93V40h0c42.81,35.91,86.63,45,104,47.24v65.48C134.65,155,90.84,164.07,48,199.93Zm131,8,0,.11-11-7.33V168h21.6ZM200,152H168V88h32a32,32,0,1,1,0,64Z'
    };
    const svg = (n) => `<svg viewBox="0 0 256 256" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
    const CSS = `:host{all:initial;position:fixed;z-index:2147483000;font-family:Inter,'Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
        *{box-sizing:border-box} button{font:inherit;border:0;cursor:pointer;margin:0;padding:0}
        .bola{position:fixed;right:18px;bottom:18px;width:52px;height:52px;border-radius:50%;background:#0b0d0d;color:#fff;display:grid;place-items:center;
            box-shadow:0 2px 4px rgb(0 0 0 / .18),0 12px 28px -8px rgb(0 0 0 / .45);transition:transform .2s cubic-bezier(.2,.8,.2,1)}
        .bola:hover{transform:scale(1.06)} .bola svg{width:23px;height:23px;fill:currentColor} .bola:focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
        .num{position:absolute;top:-3px;right:-3px;min-width:21px;height:21px;padding:0 6px;border-radius:11px;background:#d3123a;color:#fff;font-size:11.5px;font-weight:700;display:grid;place-items:center;border:2px solid #fff}
        .num.pto{min-width:14px;width:14px;height:14px;padding:0;top:2px;right:2px} .num[hidden]{display:none}
        .bola.late{animation:late 1.2s ease 2} @keyframes late{0%,100%{transform:scale(1)}30%{transform:scale(1.14)}60%{transform:scale(.97)}}
        .caja{position:fixed;right:18px;bottom:82px;width:390px;height:min(620px,calc(100vh - 110px));border-radius:18px;overflow:hidden;background:#fff;
            box-shadow:0 2px 6px rgb(0 0 0 / .12),0 30px 70px -20px rgb(0 0 0 / .5);transform-origin:bottom right;opacity:0;transform:translateY(10px) scale(.97);visibility:hidden;pointer-events:none;
            transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1),visibility 0s .22s}
        .caja.on{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1)}
        iframe{width:100%;height:100%;border:0;display:block;background:#fff}
        .aviso{position:fixed;right:18px;bottom:82px;width:290px;display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:14px;background:#0b0d0d;color:#fff;cursor:pointer;
            box-shadow:0 18px 40px -12px rgb(0 0 0 / .5);text-align:left;font-size:13px;line-height:1.35;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .25s;pointer-events:none}
        .aviso.on{opacity:1;transform:none;pointer-events:auto}
        .aviso img,.aviso .ic{width:30px;height:30px;border-radius:50%;flex:none;object-fit:cover;background:#2b2f2f;display:grid;place-items:center}
        .aviso>div{flex:1;min-width:0} .aviso .ic svg{width:16px;height:16px;fill:#fff} .aviso b{display:block;font-size:13px;margin-bottom:1px}
        .aviso div span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#d6dbdb}`;

    let host, marco, caja, bola, num, aviso, puerto, abierto = false, id = null, sinLeer = 0, entrar = false, tAviso;
    const vivo = () => { try { return !!chrome.runtime?.id; } catch (e) { return false; } };
    function sonar() {
        try {
            const C = sonar.c || (sonar.c = new AudioContext()), t = C.currentTime + .01; if (C.state === 'suspended') C.resume();
            [[880, 0], [1318.5, .1]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .28); o.connect(g).connect(C.destination); o.start(t + d); o.stop(t + d + .32); });
        } catch (e) {}
    }
    const decir = (m) => { try { puerto?.postMessage({ omtChat: 1, ...m }); } catch (e) {} };
    function pintarNum() { num.hidden = !sinLeer && !entrar; num.classList.toggle('pto', !sinLeer && entrar); num.textContent = sinLeer ? (sinLeer > 99 ? '99+' : sinLeer) : ''; }
    function abrir(a) { abierto = true; caja.classList.add('on'); aviso.classList.remove('on'); bola.innerHTML = svg('x'); bola.appendChild(num); decir({ tipo: 'visible', abierto: true }); if (a) decir({ tipo: 'ir', a }); setTimeout(() => marco.focus(), 80); }
    function cerrar() { abierto = false; caja.classList.remove('on'); bola.innerHTML = svg('chat'); bola.appendChild(num); decir({ tipo: 'visible', abierto: false }); }
    function mostrarAviso(m) {
        if (abierto) return;
        aviso.innerHTML = `${m.foto && /^data:image\//.test(m.foto) ? '<img alt="">' : `<span class="ic">${svg(m.a === 'avisos' ? 'megafono' : 'chat')}</span>`}<div><b></b><span></span></div>`;
        if (aviso.querySelector('img')) aviso.querySelector('img').src = m.foto;
        aviso.querySelector('b').textContent = m.titulo || 'Mensaje nuevo'; aviso.querySelector('div span').textContent = m.texto || '';
        aviso.onclick = () => abrir(m.a === 'avisos' ? 'avisos' : null);
        aviso.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove('on'), 6500);
        bola.classList.remove('late'); void bola.offsetWidth; bola.classList.add('late');
    }
    function alMensaje(e) {
        const d = e.data; if (!d?.omtChat) return;
        if (d.tipo === 'estado') { sinLeer = +d.sinLeer || 0; entrar = !!d.entrar; pintarNum(); }
        if (d.tipo === 'nuevo') { if (d.sonar) sonar(); mostrarAviso(d); }
        if (d.tipo === 'cerrar') cerrar();
    }
    function crear() {
        document.getElementById('omt-chat-ext')?.remove(); // el de una versión anterior de la extensión
        host = document.createElement('div'); host.id = 'omt-chat-ext';
        const r = host.attachShadow({ mode: 'closed' });
        r.innerHTML = `<style>${CSS}</style><div class="caja" role="dialog" aria-label="Chat del equipo"><iframe title="Chat del equipo" allow="clipboard-write"></iframe></div>
            <div class="aviso" role="status"></div><button class="bola" type="button" aria-label="Chat del equipo" title="Chat del equipo">${svg('chat')}<span class="num" hidden></span></button>`;
        caja = r.querySelector('.caja'); marco = r.querySelector('iframe'); bola = r.querySelector('.bola'); num = r.querySelector('.num'); aviso = r.querySelector('.aviso');
        bola.addEventListener('click', () => abierto ? cerrar() : abrir());
        // Al cargar el marco se le pasa un canal privado: por ahí van los avisos (Touchpoint no los ve)
        marco.addEventListener('load', () => {
            const c = new MessageChannel(); puerto?.close?.(); puerto = c.port1; puerto.onmessage = alMensaje;
            marco.contentWindow.postMessage({ omtChat: 1, tipo: 'puerto' }, ORIGEN_EXT, [c.port2]);
            if (abierto) decir({ tipo: 'visible', abierto: true });
        });
        cargar(); document.documentElement.appendChild(host);
    }
    const cargar = () => { marco.src = chrome.runtime.getURL('chat-marco.html') + '?id=' + encodeURIComponent(id); sinLeer = 0; entrar = false; pintarNum(); };
    function quitar() { host?.remove(); host = null; puerto = null; abierto = false; }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) cerrar(); }, true);
    const usar = (nuevo) => { nuevo = nuevo || null; if (nuevo === id && (host || !nuevo)) return; id = nuevo; if (!id) return quitar(); host ? cargar() : crear(); };
    L.get('agenteId').then(r => usar(r.agenteId));
    L.onChanged.addListener((c) => { if (c.agenteId) usar(c.agenteId.newValue); });
    const latido = setInterval(() => { if (!vivo()) { clearInterval(latido); quitar(); } }, 3000); // se actualizó la extensión: deja el lugar al script nuevo
})();
