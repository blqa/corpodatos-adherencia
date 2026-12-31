// =====================================================================
// Efecto al cambiar entre tema claro y oscuro (solo decoración)
// Tinta que cubre la pantalla, un gato gigante que pasa, el círculo de siempre, o «Sorpresa».
// Se elige en Ajustes (página del asesor) o con clic derecho sobre el botón de tema.
// Respeta «Animaciones: Pocas» y el ajuste de la computadora de reducir movimiento.
// =====================================================================
(function () {
    var root = document.documentElement;
    function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function vivo() { try { var a = localStorage.getItem('fxAnim'); return a !== 'pocas' && (!reduce || a === 'todas'); } catch (e) { return !reduce; } }
    var CSS = `
html.fx-vt-tema::view-transition-old(root), html.fx-vt-tema::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
.fx-tema-capa { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 2147483000; pointer-events: none; }
.fxg { position: absolute; left: 0; top: calc(var(--h) * -.3); height: calc(var(--h) * 1.6); will-change: transform; }
.fxg-salta { position: absolute; inset: 0; animation: fxgSalta .28s ease-in-out infinite alternate; }
.fxg-cuerpo, .fxg-cola, .fxg-cabeza, .fxg-oreja { background: repeating-linear-gradient(104deg, transparent 0 7px, var(--p) 7px 9px, transparent 9px 15px), var(--c); }
.fxg-cuerpo { position: absolute; top: 0; bottom: 0; left: var(--cola); width: var(--cu); border-radius: calc(var(--h) * .5); box-shadow: inset 0 calc(var(--h) * -.06) calc(var(--h) * .12) rgba(0,0,0,.14); }
.fxg-cola { position: absolute; left: 0; top: 34%; width: calc(var(--cola) + var(--h) * .3); height: calc(var(--h) * .17); border-radius: calc(var(--h) * .1); transform-origin: 100% 50%; animation: fxgCola .45s ease-in-out infinite alternate; }
.fxg-cabeza { position: absolute; left: calc(var(--cola) + var(--cu) - var(--h) * .35); top: calc(var(--h) * .42); width: calc(var(--h) * .9); height: calc(var(--h) * .82); border-radius: 50%; box-shadow: 0 calc(var(--h) * .02) calc(var(--h) * .06) rgba(0,0,0,.18); }
.fxg-cabeza { isolation: isolate; } .fxg-cabeza i { position: absolute; display: block; } .fxg-cabeza .fxg-oreja { z-index: -1; }
.fxg-boca { left: 41%; top: 66%; width: 18%; height: 7%; border: 3px solid var(--b); border-top: 0; border-radius: 0 0 50% 50% / 0 0 100% 100%; clip-path: inset(0 0 0 0); background: none !important; }
.fxg-oreja { left: 8%; top: -14%; width: 32%; height: 40%; clip-path: polygon(0 100%, 30% 0, 100% 100%); }
.fxg-oreja.d { left: auto; right: 8%; clip-path: polygon(0 100%, 70% 0, 100% 100%); }
.fxg-ojo { top: 34%; left: 22%; width: 16%; height: 19%; border-radius: 50%; background: var(--o); box-shadow: inset 0 0 0 3px rgba(0,0,0,.25); animation: fxgParpadea 2.2s infinite; }
.fxg-ojo.d { left: auto; right: 22%; }
.fxg-ojo::after { content: ''; position: absolute; left: 42%; top: 12%; width: 16%; height: 76%; border-radius: 50%; background: #0b0b0d; }
.fxg-nariz { left: 45%; top: 58%; width: 10%; height: 7%; background: #f29bb0; clip-path: polygon(0 0, 100% 0, 50% 100%); }
.fxg-bigotes { top: 60%; left: -14%; width: 40%; height: 13%; background: linear-gradient(var(--b), var(--b)) 0 0 / 100% 3px no-repeat, linear-gradient(var(--b), var(--b)) 0 50% / 100% 3px no-repeat, linear-gradient(var(--b), var(--b)) 0 100% / 100% 3px no-repeat; transform: rotate(-5deg); border-radius: 3px; }
.fxg-bigotes.d { left: auto; right: -14%; transform: rotate(5deg); }
@keyframes fxgSalta { from { transform: translateY(0) rotate(-.4deg); } to { transform: translateY(calc(var(--h) * -.025)) rotate(.4deg); } }
@keyframes fxgCola { from { transform: rotate(-14deg); } to { transform: rotate(10deg); } }
@keyframes fxgParpadea { 0%, 88%, 100% { transform: scaleY(1); } 93% { transform: scaleY(.08); } }
.fx-ef-menu { position: fixed; z-index: 2147483001; min-width: 190px; padding: 6px; border-radius: 12px; background: var(--surface, #fff); color: var(--text, #111); border: 1px solid var(--border, rgba(0,0,0,.1)); box-shadow: 0 12px 36px rgba(0,0,0,.18); font: 13px/1.3 Inter, system-ui, sans-serif; animation: fxEfIn .15s ease both; }
@keyframes fxEfIn { from { opacity: 0; transform: translateY(-4px); } }
.fx-ef-menu p { margin: 4px 8px 6px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; opacity: .6; }
.fx-ef-menu button { display: block; width: 100%; text-align: left; padding: 7px 10px; border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; cursor: pointer; }
.fx-ef-menu button:hover { background: var(--brand-soft, rgba(0,0,0,.05)); }
.fx-ef-menu button.active { background: var(--brand-soft, rgba(0,0,0,.06)); color: var(--brand-text, inherit); font-weight: 600; }
.fx-ef-menu button.active::after { content: '✓'; float: right; }
`;
    // ---------- Cambio de tema con efecto: tinta, gato, círculo o sorpresa ----------
    // Se elige en Ajustes (página del asesor) o con clic derecho sobre el botón de tema. Se guarda en esta computadora.
    var CLAVE_EF = 'fxTema', EFECTOS = { tinta: 'Tinta', gato: 'Gato', circulo: 'Círculo', sorpresa: 'Sorpresa' }, ultimoEf = '';
    function efectoElegido() { try { var v = localStorage.getItem(CLAVE_EF); return EFECTOS[v] ? v : 'sorpresa'; } catch (e) { return 'sorpresa'; } }
    function efectoDeHoy() {
        var v = efectoElegido(); if (v !== 'sorpresa') return v;
        var op = ['tinta', 'gato', 'circulo'].filter(function (x) { return x !== ultimoEf; });
        return (ultimoEf = op[Math.floor(Math.random() * op.length)]);
    }
    window.fxEfectoTema = function (v) { if (EFECTOS[v]) { try { localStorage.setItem(CLAVE_EF, v); } catch (e) {} } pintarEfectos(); };
    function pintarEfectos() { $$('[data-fx-tema]').forEach(function (b) { var on = b.dataset.fxTema === efectoElegido(); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }); }

    // Colores del tema al que vamos (se leen sin que se alcance a pintar nada)
    function coloresDe(oscuro) {
        var tenia = root.classList.contains('dark');
        root.classList.toggle('dark', oscuro);
        var cs = getComputedStyle(root), bg = cs.getPropertyValue('--bg').trim() || (oscuro ? '#0a0d14' : '#f5f6f8');
        var tx = cs.getPropertyValue('--text').trim() || (oscuro ? '#e5e7eb' : '#111827');
        root.classList.toggle('dark', tenia);
        return { bg: bg, tx: tx };
    }
    // ¿A qué tema lleva este botón? null = se queda igual
    function destino(b) {
        var ahora = root.classList.contains('dark'), v = b.dataset && b.dataset.v;
        if (b.closest('[data-pref="tema"]')) {
            var osc = v === 'oscuro' || (v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
            return osc === ahora ? null : osc;
        }
        return !ahora;
    }
    function capa() { var c = document.createElement('div'); c.className = 'fx-tema-capa'; document.body.appendChild(c); return c; }

    // Tinta: brazos de tinta salen del botón, cubren todo, cambia el tema y la tinta se abre desde el mismo punto
    function tintaSimple(x, y, oscuro, cambiar, fin) {
        var col = coloresDe(oscuro), W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
        var cv = document.createElement('canvas'); cv.className = 'fx-tema-capa'; cv.width = W * dpr; cv.height = H * dpr;
        document.body.appendChild(cv);
        var g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineCap = 'round'; g.lineJoin = 'round';
                var R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), rnd = Math.random;
        var brazos = [];
        function brazo(px, py, ang, ancho, vel, hijo) {
            brazos.push({ x: px, y: py, a: ang, w: ancho, v: vel, f: 2 + rnd() * 5, k: .9 + rnd() * 1.6, fi: rnd() * 6.3, vida: 0, c: (rnd() - .5) * 2.6, hijo: hijo, rama: hijo ? 9 : .25 + rnd() * .45 });
        }
        for (var i = 0; i < 26; i++) brazo(x, y, (i / 26) * 6.283 + rnd() * .3, 14 + rnd() * 34, (R / 650) * (.75 + rnd() * .6), false);
        var T1 = 1050, T2 = 560, t0 = performance.now(), prev = t0, cambiado = false;
        function borde(r, t, n) { // mancha con orilla ondulada
            g.beginPath();
            for (var j = 0; j <= n; j++) { var a = j / n * 6.283, rr = r * (1 + .07 * Math.sin(a * 5 + t * .004) + .05 * Math.sin(a * 11 - t * .006)); g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
            g.closePath(); g.fill();
        }
        function cuadro(ahora) {
            var t = ahora - t0, dt = Math.min(40, ahora - prev); prev = ahora;
            if (t < T1) {
                g.fillStyle = col.bg;
                brazos.slice().forEach(function (b) {
                    b.vida += dt / T1;
                    // El brazo se va doblando poco a poco, como tinta que busca camino
                    b.a += (b.c + Math.sin(b.vida * b.f + b.fi) * 1.6 + (rnd() - .5) * 1.2) * b.k * dt * .0016;
                    var nx = b.x + Math.cos(b.a) * b.v * dt, ny = b.y + Math.sin(b.a) * b.v * dt;
                    var w = Math.max(2.5, b.w * (1 - b.vida * .75) * (1 + .22 * Math.sin(b.vida * 23 + b.fi)));
                    // Se dibuja con círculos muy juntos para que se vea continuo aunque la PC vaya lenta
                    var d = Math.hypot(nx - b.x, ny - b.y), paso = Math.max(1.2, w * .28), n = Math.ceil(d / paso);
                    for (var s2 = 1; s2 <= n; s2++) {
                        var px = b.x + (nx - b.x) * s2 / n, py = b.y + (ny - b.y) * s2 / n;
                        g.fillStyle = col.bg; g.beginPath(); g.arc(px, py, w / 2, 0, 6.283); g.fill();
                    }
                    g.fillStyle = col.bg;
                    if (rnd() < .03) { var ang = b.a + (rnd() < .5 ? -1.57 : 1.57), dd = w * (.8 + rnd()); g.beginPath(); g.arc(nx + Math.cos(ang) * dd, ny + Math.sin(ang) * dd, w * (.18 + rnd() * .3), 0, 6.283); g.fill(); }
                    if (!b.hijo && b.vida > b.rama) { b.rama = 9; brazo(nx, ny, b.a + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .6), b.w * .55, b.v * .9, true); }
                    b.x = nx; b.y = ny;
                });
                var p = t / T1; g.fillStyle = col.bg; borde(R * 1.12 * p * p * (.4 + .6 * p), t, 90);
                return requestAnimationFrame(cuadro);
            }
            if (!cambiado) { cambiado = true; g.fillStyle = col.bg; g.fillRect(0, 0, W, H); cambiar(); }
            var q = (t - T1) / T2;
            if (q >= 1) { cv.remove(); return fin(); }
            g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
            borde(R * 1.15 * (1 - Math.pow(1 - q, 3)), t, 90);
            g.globalCompositeOperation = 'source-over';
            requestAnimationFrame(cuadro);
        }
        requestAnimationFrame(cuadro);
    }

    // Tinta líquida (WebGL): los brazos se dibujan como un "campo" suave en un lienzo chico y un shader
    // lo convierte en un líquido con orilla, relieve y brillo (tipo simbionte). Si no hay WebGL, usa la tinta simple.
    var VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    var FS = [
        'precision mediump float;varying vec2 uv;uniform sampler2D f;uniform vec2 px;uniform vec3 col;uniform float osc;uniform float t;',
        'float F(vec2 q){return texture2D(f,q).a;}',
        'void main(){',
        ' vec2 q=uv+vec2(sin(uv.y*38.+t*2.7)+sin(uv.y*91.-t*4.1)*.4,cos(uv.x*33.-t*2.2)+cos(uv.x*87.+t*3.3)*.4)*.0016;',
        ' float v=F(q);float a=smoothstep(.40,.47,v);',
        ' if(a<.002){gl_FragColor=vec4(0.);return;}',
        ' float gx=F(q+vec2(px.x,0.))-F(q-vec2(px.x,0.));float gy=F(q+vec2(0.,px.y))-F(q-vec2(0.,px.y));',
        ' vec3 n=normalize(vec3(-gx*4.,-gy*4.,1.));',
        ' vec3 L=normalize(vec3(-.45,.55,.7));float d=max(dot(n,L),0.);',
        ' float s=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),28.);',
        ' float s2=pow(max(dot(reflect(-normalize(vec3(.6,-.3,.75)),n),vec3(0.,0.,1.)),0.),60.);',
        ' float e=1.-n.z;vec3 c;',
        ' if(osc>.5){c=col+vec3(.16,.18,.24)*e*1.6+vec3(.08,.09,.12)*d*e+vec3(.95)*s*.9+vec3(.55,.6,.75)*s2*.6;}',
        ' else{c=col*(1.-e*.38)*(.9+.1*d)+vec3(1.)*s*.35;c=mix(c,col*.72,smoothstep(.47,.40,v+.03)*.5);}',
        ' gl_FragColor=vec4(c*a,a);}'
    ].join('\n');
    function tinta(x, y, oscuro, cambiar, fin) {
        var col = coloresDe(oscuro), W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.25);
        var cv = document.createElement('canvas'), gl = null;
        try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); } catch (e) {}
        if (!gl) return tintaSimple(x, y, oscuro, cambiar, fin);
        function sh(tp, src) { var s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
        var pr;
        try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw 0; }
        catch (e) { return tintaSimple(x, y, oscuro, cambiar, fin); }
        cv.className = 'fx-tema-capa'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        document.body.appendChild(cv);
        gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(pr);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
        var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        // Campo a la mitad de tamaño: barato de dibujar y de subir
        var K = .5, fw = Math.ceil(W * K), fh = Math.ceil(H * K), fc = document.createElement('canvas'); fc.width = fw; fc.height = fh;
        var g = fc.getContext('2d');
        gl.uniform2f(gl.getUniformLocation(pr, 'px'), 1.5 / fw, 1.5 / fh);
        var hx = function (h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h.slice(0, 6), 16); return isNaN(n) ? null : [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
        var rgb = hx(col.bg) || (oscuro ? [.04, .05, .08] : [.96, .965, .973]);
        gl.uniform3f(gl.getUniformLocation(pr, 'col'), rgb[0], rgb[1], rgb[2]);
        gl.uniform1f(gl.getUniformLocation(pr, 'osc'), oscuro ? 1 : 0);
        var uT = gl.getUniformLocation(pr, 't');
        // Gota suave que se estampa (los bordes se suman y se funden como metaballs)
        var sp = document.createElement('canvas'); sp.width = sp.height = 128; var sg = sp.getContext('2d'), rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
        rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.45, 'rgba(255,255,255,.62)'); rg.addColorStop(.75, 'rgba(255,255,255,.2)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
        function gota(px2, py2, r) { r *= K; g.drawImage(sp, px2 * K - r, py2 * K - r, r * 2, r * 2); }

        var R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), rnd = Math.random, brazos = [], gotas = [];
        function brazo(px2, py2, ang, ancho, vel, nivel) {
            brazos.push({ x: px2, y: py2, a: ang, w: ancho, v: vel, f: 3 + rnd() * 6, k: .8 + rnd() * 1.5, fi: rnd() * 6.3, c: (rnd() - .5) * 3, vida: 0, nivel: nivel, rama: nivel < 2 ? .18 + rnd() * .4 : 9 });
        }
        var N = W < 700 ? 16 : 24;
        for (var i = 0; i < N; i++) brazo(x, y, (i / N) * 6.283 + rnd() * .35, 22 + rnd() * 40, (R / 620) * (.7 + rnd() * .65), 0);
        var T1 = 1150, T2 = 900, t0 = performance.now(), prev = t0, cambiado = false, huecos = [];
        g.globalCompositeOperation = 'lighter';
        function pinta(t) { gl.uniform1f(uT, t / 1000); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        function cuadro(ahora) {
            var t = ahora - t0, dt = Math.min(34, ahora - prev); prev = ahora;
            if (t < T1) {
                brazos.slice().forEach(function (b) {
                    b.vida += dt / T1;
                    b.a += (b.c + Math.sin(b.vida * b.f + b.fi) * 2.2) * b.k * dt * .0015;
                    var nx = b.x + Math.cos(b.a) * b.v * dt, ny = b.y + Math.sin(b.a) * b.v * dt;
                    var w = Math.max(5, b.w * (1 - b.vida * .7) * (1 + .3 * Math.sin(b.vida * 26 + b.fi)));
                    var d = Math.hypot(nx - b.x, ny - b.y), n = Math.max(1, Math.ceil(d / (w * .3)));
                    for (var s = 1; s <= n; s++) gota(b.x + (nx - b.x) * s / n, b.y + (ny - b.y) * s / n, w);
                    if (b.vida > b.rama) { b.rama = b.vida + .25 + rnd() * .3; if (b.nivel < 2) brazo(nx, ny, b.a + (rnd() < .5 ? -1 : 1) * (.45 + rnd() * .7), b.w * .6, b.v * .92, b.nivel + 1); }
                    if (rnd() < .035) gotas.push({ x: nx, y: ny, vx: Math.cos(b.a + (rnd() - .5) * 1.4) * b.v * (1.2 + rnd()), vy: Math.sin(b.a + (rnd() - .5) * 1.4) * b.v * (1.2 + rnd()), r: w * (.35 + rnd() * .4), vida: 1 });
                    b.x = nx; b.y = ny;
                });
                gotas.forEach(function (o) { if (o.vida <= 0) return; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= .94; o.vy *= .94; o.vida -= dt / 380; gota(o.x, o.y, o.r); });
                // La masa del centro crece y al final cubre todo
                var p = t / T1, rc = R * 1.25 * p * p * (.35 + .65 * p);
                for (var j = 0; j < 7; j++) { var aa = j / 7 * 6.283 + t * .002; gota(x + Math.cos(aa) * rc * .35, y + Math.sin(aa) * rc * .35, rc * (.9 + .12 * Math.sin(t * .006 + j))); }
                pinta(t);
                return requestAnimationFrame(cuadro);
            }
            if (!cambiado) {
                cambiado = true; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, fw, fh); pinta(t); cambiar();
                g.globalCompositeOperation = 'destination-out';
                for (var h = 0; h < 16; h++) { var ah = rnd() * 6.283, dh = rnd() * R * .9; huecos.push({ x: x + Math.cos(ah) * dh, y: y + Math.sin(ah) * dh, ini: .08 + rnd() * .45, tam: R * (.12 + rnd() * .35) }); }
            }
            var q = (t - T1) / T2;
            if (q >= 1) { cv.remove(); try { gl.getExtension('WEBGL_lose_context').loseContext(); } catch (e) {} return fin(); }
            // La tinta se abre desde el botón y en varios puntos, dejando hilos que se estiran antes de romperse
            var e = 1 - Math.pow(1 - q, 2.4);
            gota(x, y, R * 2.6 * e);
            huecos.forEach(function (o) { if (q > o.ini) { var k2 = (q - o.ini) / (1 - o.ini); gota(o.x, o.y, o.tam * (.3 + 1.7 * k2) * (1 + .1 * Math.sin(t * .01))); } });
            pinta(t);
            requestAnimationFrame(cuadro);
        }
        requestAnimationFrame(cuadro);
    }

    // Gato: un gato gigante pasa por la pantalla; cuando su cuerpo la tapa completa, cambia el tema
    function gato(oscuro, cambiar, fin) {
        var col = coloresDe(oscuro), W = innerWidth, H = innerHeight;
        var cola = W * .55, cuerpo = W + H * 1.3, cabeza = H * .55, total = cola + cuerpo + cabeza, D = total + W;
        var ojo = oscuro ? '#f5c542' : '#58b8f0', pelo = oscuro ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.045)', bigote = oscuro ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.4)';
        var c = capa(); c.style.overflow = 'hidden';
        c.innerHTML = '<div class="fxg" style="width:' + total + 'px;--c:' + col.bg + ';--p:' + pelo + ';--o:' + ojo + ';--b:' + bigote + ';--h:' + H + 'px;--cola:' + cola + 'px;--cu:' + cuerpo + 'px">' +
            '<div class="fxg-salta"><div class="fxg-cola"></div><div class="fxg-cuerpo"></div>' +
            '<div class="fxg-cabeza"><i class="fxg-oreja"></i><i class="fxg-oreja d"></i><i class="fxg-ojo"></i><i class="fxg-ojo d"></i><i class="fxg-nariz"></i><i class="fxg-boca"></i><i class="fxg-bigotes"></i><i class="fxg-bigotes d"></i></div></div></div>';
        var el = c.firstChild, dur = Math.max(2200, Math.min(3400, D / 1.9));
        var anim = el.animate({ transform: ['translateX(' + (-total) + 'px)', 'translateX(' + W + 'px)'] }, { duration: dur, easing: 'linear', fill: 'forwards' });
        // El centro del cuerpo pasa por el centro de la pantalla
        var p = (W / 2 - cola - cuerpo / 2 + total) / D;
        setTimeout(cambiar, dur * p);
        anim.finished.then(function () { c.remove(); fin(); }, function () { c.remove(); fin(); });
    }

    // Círculo: el tema nuevo se abre en círculo desde el botón (necesita Chrome o Edge recientes)
    function circulo(x, y, cambiar, fin) {
        if (!document.startViewTransition) { cambiar(); return fin(); }
        var vt = document.startViewTransition(cambiar);
        vt.ready.then(function () {
            var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            root.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
                { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
        }).catch(function () {});
        vt.finished.finally(fin);
    }

    // Menú para elegir el efecto (clic derecho sobre el botón de tema)
    function menuEfectos(b, e) {
        cerrarMenuEf();
        var m = document.createElement('div'); m.className = 'fx-ef-menu'; m.setAttribute('role', 'menu');
        m.innerHTML = '<p>Efecto al cambiar de tema</p>' + Object.keys(EFECTOS).map(function (k) { return '<button type="button" role="menuitemradio" data-fx-tema="' + k + '">' + EFECTOS[k] + '</button>'; }).join('');
        document.body.appendChild(m); pintarEfectos();
        var r = m.getBoundingClientRect();
        m.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + 'px';
        m.style.top = Math.max(8, Math.min(e.clientY, innerHeight - r.height - 8)) + 'px';
        m.addEventListener('click', function (ev) { var o = ev.target.closest('[data-fx-tema]'); if (!o) return; fxEfectoTema(o.dataset.fxTema); setTimeout(cerrarMenuEf, 160); });
        setTimeout(function () { document.addEventListener('pointerdown', fueraMenu, true); document.addEventListener('keydown', escMenu); }, 0);
        m.querySelector('.active') && m.querySelector('.active').focus({ preventScroll: true });
    }
    function fueraMenu(e) { if (!e.target.closest('.fx-ef-menu')) cerrarMenuEf(); }
    function escMenu(e) { if (e.key === 'Escape') cerrarMenuEf(); }
    function cerrarMenuEf() { $$('.fx-ef-menu').forEach(function (m) { m.remove(); }); document.removeEventListener('pointerdown', fueraMenu, true); document.removeEventListener('keydown', escMenu); }

    var SEL_TEMA = '[onclick*="toggleTheme"], [data-a="tema"], [data-x="tema"], [data-pref="tema"] button';
    function avisoClicDerecho() {
        $$(SEL_TEMA).forEach(function (b) {
            if (b.__fxT || b.closest('[data-pref="tema"]')) return; b.__fxT = 1;
            b.title = (b.title ? b.title + '. ' : '') + 'Clic derecho: elegir el efecto';
        });
    }


    var SEL_TEMA = '[onclick*="toggleTheme"], [data-a="tema"], [data-x="tema"], [data-pref="tema"] button';
    function avisoClicDerecho() {
        $$(SEL_TEMA).forEach(function (b) {
            if (b.__fxT || b.closest('[data-pref="tema"]')) return; b.__fxT = 1;
            b.title = (b.title ? b.title + '. ' : '') + 'Clic derecho: elegir el efecto';
        });
    }
    function iniciar() {
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        avisoClicDerecho(); setTimeout(avisoClicDerecho, 1500); setTimeout(avisoClicDerecho, 5000);
        pintarEfectos();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

    document.addEventListener('contextmenu', function (e) {
        var b = e.target.closest && e.target.closest(SEL_TEMA);
        if (!b || b.closest('[data-pref="tema"]')) return;
        e.preventDefault(); menuEfectos(b, e);
    });
    // Se escucha en captura, antes que el botón: se pausa el clic, corre el efecto y a la mitad se deja pasar el clic
    var pasando = false, ocupado = false;
    document.addEventListener('click', function (e) {
        if (pasando || !vivo()) return;
        var b = e.target.closest && e.target.closest(SEL_TEMA); if (!b || b.disabled) return;
        if (ocupado) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        var va = destino(b); if (va === null) return; // ya está en ese tema
        e.preventDefault(); e.stopImmediatePropagation();
        var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (!r.width) { x = innerWidth / 2; y = innerHeight / 2; }
        function cambiar() { pasando = true; try { b.click(); } finally { pasando = false; } }
        ocupado = true; root.classList.add('fx-vt-tema');
        function fin() { ocupado = false; root.classList.remove('fx-vt-tema'); }
        var ef = efectoDeHoy();
        try {
            if (ef === 'tinta') tinta(x, y, va, cambiar, fin);
            else if (ef === 'gato') gato(va, cambiar, fin);
            else circulo(x, y, cambiar, fin);
        } catch (err) { fin(); cambiar(); }
    }, true);
})();
