// =====================================================================
// Formato del texto del chat y de los avisos.
// Se escribe como en WhatsApp y se ve con formato:
//   **negritas**   _cursivas_   ~~tachado~~   # Título (solo al inicio del renglón)
//   - viñeta       1. lista numerada          los enlaces https://… se vuelven link
// Primero se escapa todo el HTML: nadie puede meter código en un mensaje.
// =====================================================================
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function enLinea(t) {
    let s = esc(t);
    // Enlaces primero, para que los asteriscos o guiones bajos de una dirección no se vuelvan formato
    const links = [];
    s = s.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, (u) => { links.push(u); return `\u0000${links.length - 1}\u0000`; });
    s = s.replace(/\*\*(?=\S)([^*]*?\S)\*\*/g, '<b>$1</b>')
        .replace(/(^|[\s(])_(?=\S)([^_]*?\S)_(?=$|[\s).,;:!?])/g, '$1<i>$2</i>')
        .replace(/(^|[\s(])\*(?=\S)([^*]*?\S)\*(?=$|[\s).,;:!?])/g, '$1<i>$2</i>')
        .replace(/~~(?=\S)([^~]*?\S)~~/g, '<s>$1</s>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<a href="${links[i]}" target="_blank" rel="noopener noreferrer">${links[i]}</a>`);
}

/** Texto → HTML seguro, con renglones, listas y títulos */
export function formatear(texto) {
    const renglones = String(texto ?? '').replace(/\r\n/g, '\n').split('\n'), out = [];
    let lista = null; // 'ul' | 'ol'
    const cerrar = () => { if (lista) { out.push(`</${lista}>`); lista = null; } };
    for (const r of renglones) {
        let m;
        if ((m = /^\s*[-•*]\s+(.*)$/.exec(r))) { if (lista !== 'ul') { cerrar(); out.push('<ul>'); lista = 'ul'; } out.push(`<li>${enLinea(m[1])}</li>`); continue; }
        if ((m = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(r))) { if (lista !== 'ol') { cerrar(); out.push(`<ol start="${+m[1]}">`); lista = 'ol'; } out.push(`<li>${enLinea(m[2])}</li>`); continue; }
        cerrar();
        if ((m = /^#{1,3}\s+(.*)$/.exec(r))) { out.push(`<p class="ct-tit">${enLinea(m[1])}</p>`); continue; }
        out.push(r.trim() ? `<p>${enLinea(r)}</p>` : '<p class="fv"></p>');
    }
    cerrar();
    // Sin renglones vacíos al principio ni al final
    while (out[0] === '<p class="fv"></p>') out.shift();
    while (out[out.length - 1] === '<p class="fv"></p>') out.pop();
    return out.join('');
}

/** Texto sin formato, para la vista previa de una conversación o un aviso */
export function plano(texto, max = 90) {
    const t = String(texto ?? '').replace(/\*\*|~~/g, '').replace(/(^|\s)[_*](?=\S)/g, '$1').replace(/(\S)[_*](?=\s|$)/g, '$1').replace(/^#{1,3}\s+/gm, '').replace(/^\s*[-•]\s+/gm, '• ').replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
}

/** Los botones de formato: envuelven lo seleccionado (o ponen las marcas donde está el cursor) */
export function aplicarFormato(area, que) {
    const { selectionStart: a, selectionEnd: b, value: v } = area, sel = v.slice(a, b);
    const marcas = { negrita: '**', cursiva: '_', tachado: '~~' };
    let nuevo, ini, fin;
    if (marcas[que]) {
        const m = marcas[que];
        nuevo = v.slice(0, a) + m + sel + m + v.slice(b); ini = a + m.length; fin = ini + sel.length;
    } else if (que === 'lista' || que === 'numeros' || que === 'titulo') {
        const desde = v.lastIndexOf('\n', a - 1) + 1, hasta = b > a && v[b - 1] === '\n' ? b - 1 : (v.indexOf('\n', b) === -1 ? v.length : v.indexOf('\n', b));
        const lineas = v.slice(desde, hasta).split('\n');
        const hecho = lineas.map((l, i) => que === 'lista' ? (/^\s*[-•]\s/.test(l) ? l.replace(/^\s*[-•]\s/, '') : '- ' + l)
            : que === 'numeros' ? (/^\s*\d+[.)]\s/.test(l) ? l.replace(/^\s*\d+[.)]\s/, '') : `${i + 1}. ` + l)
            : (/^#\s/.test(l) ? l.slice(2) : '# ' + l)).join('\n');
        nuevo = v.slice(0, desde) + hecho + v.slice(hasta); ini = desde; fin = desde + hecho.length;
        if (a === b) ini = fin; // sin selección: el cursor queda al final del renglón
    } else if (que === 'enlace') {
        const url = /^https?:\/\//.test(sel) ? sel : 'https://';
        nuevo = v.slice(0, a) + (sel && !/^https?:\/\//.test(sel) ? sel + ' ' : '') + url + v.slice(b);
        fin = a + (sel && !/^https?:\/\//.test(sel) ? sel.length + 1 : 0) + url.length; ini = url === 'https://' ? fin : fin;
    } else return;
    area.value = nuevo; area.focus(); area.setSelectionRange(ini, fin);
    area.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Al dar Enter en un renglón de lista sigue la lista ("- " o "2. "); en un renglón de lista vacío, la termina. true si lo hizo */
export function seguirLista(area) {
    const { selectionStart: a, selectionEnd: b, value: v } = area; if (a !== b) return false;
    const ini = v.lastIndexOf('\n', a - 1) + 1, m = /^(\s*)([-•]|\d{1,3}[.)])\s(.*)$/.exec(v.slice(ini, a)); if (!m) return false;
    if (!m[3].trim()) { area.value = v.slice(0, ini) + v.slice(a); area.setSelectionRange(ini, ini); }
    else {
        const ins = '\n' + m[1] + (/\d/.test(m[2]) ? (parseInt(m[2], 10) + 1) + m[2].slice(-1) : m[2]) + ' ';
        area.value = v.slice(0, a) + ins + v.slice(a); area.setSelectionRange(a + ins.length, a + ins.length);
    }
    area.dispatchEvent(new Event('input', { bubbles: true })); return true;
}
