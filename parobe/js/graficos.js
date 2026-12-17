// Gráficos em SVG, sem dependências (a CSP do site só aceita scripts do próprio domínio).
//
// Cada gráfico é uma <figure> com título, legenda, o SVG, uma dica (tooltip) que segue o ponteiro
// ou o teclado, a fonte e a tabela com os mesmos dados. As cores vêm de variáveis CSS (--s1…, --tinta…),
// aplicadas pelo CSSOM (el.style), o que a CSP permite, ao contrário de atributos style no HTML.
// Textos de fora (nomes de fornecedores, por exemplo) entram sempre por textContent.

const SVG = 'http://www.w3.org/2000/svg';

// Ajuste global de tamanho: a revista usa gráficos mais baixos para caber uma matéria por folha.
const AJUSTE = { altura: 1, linhaBarra: 30, linhaPiramide: 15 };
export function configurar(opcoes) { Object.assign(AJUSTE, opcoes); }

// ---------- Utilitários de DOM ----------

export function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
}

function s(tag, attrs = {}, estilo = {}) {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    Object.assign(e.style, estilo);
    return e;
}

function texto(x, y, conteudo, { ancora = 'start', classe = 'rotulo', base = 'middle' } = {}) {
    const t = s('text', { x, y, 'text-anchor': ancora, 'dominant-baseline': base, class: classe });
    t.textContent = conteudo;
    return t;
}

// Largura aproximada de um texto (sem medir no DOM, para funcionar antes de anexar).
const largura = (t, px = 12) => String(t).length * px * 0.58;

// ---------- Escalas ----------

// Marcas "redondas" do eixo entre min e max.
export function marcas(min, max, n = 5) {
    if (min === max) { max = min + 1; }
    const passo0 = (max - min) / n;
    const mag = 10 ** Math.floor(Math.log10(passo0));
    const r = passo0 / mag;
    const passo = (r >= 7.5 ? 10 : r >= 3.5 ? 5 : r >= 1.5 ? 2 : 1) * mag;
    const t0 = Math.floor(min / passo) * passo, t1 = Math.ceil(max / passo) * passo;
    const out = [];
    for (let v = t0; v <= t1 + passo / 2; v += passo) out.push(Math.round(v / passo) * passo);
    return out;
}

const escala = (d0, d1, r0, r1) => (v) => (d1 === d0 ? (r0 + r1) / 2 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0));

// Escolhe quais rótulos do eixo x mostrar para não se sobreporem.
function rotulosX(n, larguraPlot, larguraRotulo) {
    const cabe = Math.max(1, Math.floor(larguraPlot / (larguraRotulo + 10)));
    const passo = Math.max(1, Math.ceil(n / cabe));
    const idx = [];
    for (let i = n - 1; i >= 0; i -= passo) idx.unshift(i);  // ancora no último (o mais recente)
    return idx;
}

// Coluna com cantos de 4 px só na ponta do dado (quadrada na linha de base).
function caminhoColuna(x, w, yBase, yPonta, r = 4) {
    const h = Math.abs(yBase - yPonta);
    r = Math.min(r, w / 2, h);
    if (yPonta <= yBase) {
        return `M${x},${yBase}V${yPonta + r}Q${x},${yPonta} ${x + r},${yPonta}H${x + w - r}Q${x + w},${yPonta} ${x + w},${yPonta + r}V${yBase}Z`;
    }
    return `M${x},${yBase}V${yPonta - r}Q${x},${yPonta} ${x + r},${yPonta}H${x + w - r}Q${x + w},${yPonta} ${x + w},${yPonta - r}V${yBase}Z`;
}

// Barra horizontal com a ponta arredondada (para a direita ou para a esquerda).
function caminhoBarra(xBase, xPonta, y, h, r = 4) {
    const w = Math.abs(xPonta - xBase);
    r = Math.min(r, h / 2, w);
    if (xPonta >= xBase) {
        return `M${xBase},${y}H${xPonta - r}Q${xPonta},${y} ${xPonta},${y + r}V${y + h - r}Q${xPonta},${y + h} ${xPonta - r},${y + h}H${xBase}Z`;
    }
    return `M${xBase},${y}H${xPonta + r}Q${xPonta},${y} ${xPonta},${y + r}V${y + h - r}Q${xPonta},${y + h} ${xPonta + r},${y + h}H${xBase}Z`;
}

// ---------- Figura (moldura comum) ----------

// legenda: [{ nome, cor, tipo: 'linha' | 'bloco' | 'faixa' | 'referencia' }]
// tabela: { colunas: [..], linhas: [[..]] }
export function figura(pai, { titulo, subtitulo, fonte, legenda = [], tabela, classe = '' }) {
    const fig = el('figure', `grafico ${classe}`.trim());
    const cab = el('header', 'grafico-cab');
    cab.append(el('h3', null, titulo));
    if (subtitulo) cab.append(el('p', 'grafico-sub', subtitulo));
    fig.append(cab);
    if (legenda.length) {
        const ul = el('ul', 'legenda');
        for (const item of legenda) {
            const li = el('li');
            const chave = el('span', `chave chave-${item.tipo ?? 'bloco'}`);
            chave.style.setProperty('--cor', item.cor);
            li.append(chave, document.createTextNode(item.nome));
            ul.append(li);
        }
        fig.append(ul);
    }
    const area = el('div', 'grafico-area');
    fig.append(area);
    if (fonte) fig.append(el('figcaption', 'grafico-fonte', fonte));
    if (tabela) fig.append(tabelaDeDados(tabela));
    pai.append(fig);
    return { fig, area };
}

function tabelaDeDados({ colunas, linhas }) {
    const d = el('details', 'grafico-tabela');
    d.append(el('summary', null, 'Ver os dados em tabela'));
    const envolve = el('div', 'tabela-rolagem');
    const t = el('table');
    const tr = el('tr');
    for (const c of colunas) tr.append(el('th', null, c));
    const cab = el('thead');
    cab.append(tr);
    t.append(cab);
    const tb = el('tbody');
    for (const l of linhas) {
        const r = el('tr');
        for (const v of l) r.append(el('td', null, v ?? '—'));
        tb.append(r);
    }
    t.append(tb);
    envolve.append(t);
    d.append(envolve);
    return d;
}

// Desenha e redesenha quando a largura muda (celular girando, janela redimensionada).
function montar(area, desenhar, alturaBase, { fixa = false } = {}) {
    const altura = fixa ? alturaBase : Math.round(alturaBase * AJUSTE.altura);
    let ultima = 0;
    const render = () => {
        const w = Math.max(260, Math.round(area.clientWidth || 600));
        if (Math.abs(w - ultima) < 4) return;
        ultima = w;
        const svg = s('svg', { viewBox: `0 0 ${w} ${altura}`, width: w, height: altura, role: 'img', focusable: 'false' });
        area.querySelector('svg')?.remove();
        area.querySelector('.dica')?.remove();
        area.prepend(svg);
        desenhar(svg, w, altura);
    };
    render();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(render).observe(area);
}

// ---------- Dica (tooltip) e interação ----------

// n posições; posicao(i) → coordenada no eixo (x ou y); conteudo(i) → { titulo, linhas: [{ cor, nome, valor }] };
// destacar(i | null) mostra a mira ou realça a marca. Funciona com ponteiro e com as setas do teclado.
function interagir(area, svg, { n, eixo = 'x', posicao, conteudo, destacar, rotulo }) {
    const dica = el('div', 'dica');
    dica.setAttribute('role', 'status');
    area.append(dica);
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', rotulo ?? 'Gráfico');
    let atual = null;

    const mostrar = (i, cx, cy) => {
        if (i == null) { dica.classList.remove('visivel'); destacar(null); atual = null; return; }
        atual = i;
        destacar(i);
        const c = conteudo(i);
        dica.replaceChildren();
        dica.append(el('div', 'dica-titulo', c.titulo));
        for (const l of c.linhas) {
            const linha = el('div', 'dica-linha');
            const chave = el('span', `chave chave-${l.tipo ?? 'linha'}`);
            chave.style.setProperty('--cor', l.cor);
            linha.append(el('strong', null, l.valor), chave, el('span', 'dica-nome', l.nome));
            dica.append(linha);
        }
        dica.classList.add('visivel');
        const larg = area.clientWidth;
        const dx = dica.offsetWidth, dy = dica.offsetHeight;
        let x = cx + 14, y = cy - dy - 10;
        if (x + dx > larg) x = cx - dx - 14;
        if (y < 0) y = cy + 14;
        dica.style.left = `${Math.max(0, x)}px`;
        dica.style.top = `${y}px`;
    };

    const maisProximo = (v) => {
        let melhor = 0, dist = Infinity;
        for (let i = 0; i < n; i++) {
            const d = Math.abs(posicao(i) - v);
            if (d < dist) { dist = d; melhor = i; }
        }
        return melhor;
    };

    svg.addEventListener('pointermove', (ev) => {
        const r = svg.getBoundingClientRect();
        const esc = r.width / svg.viewBox.baseVal.width;
        const vx = (ev.clientX - r.left) / esc, vy = (ev.clientY - r.top) / esc;
        const i = maisProximo(eixo === 'x' ? vx : vy);
        mostrar(i, ev.clientX - r.left, ev.clientY - r.top);
    });
    svg.addEventListener('pointerleave', () => mostrar(null));
    svg.addEventListener('blur', () => mostrar(null));
    svg.addEventListener('keydown', (ev) => {
        const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
        if (!passo) return;
        ev.preventDefault();
        const i = atual == null ? (passo > 0 ? 0 : n - 1) : Math.min(n - 1, Math.max(0, atual + passo));
        const r = svg.getBoundingClientRect();
        const esc = r.width / svg.viewBox.baseVal.width;
        const p = posicao(i) * esc;
        mostrar(i, eixo === 'x' ? p : r.width / 2, eixo === 'x' ? r.height / 3 : p);
    });
}

// ---------- Eixo y com grade ----------

function eixoY(svg, { min, max, y, x0, x1, formato }) {
    const g = s('g', { class: 'eixo' });
    for (const v of marcas(min, max, 4)) {
        if (v < min - 1e-9 || v > max + 1e-9) continue;
        g.append(s('line', { x1: x0, x2: x1, y1: y(v), y2: y(v), class: v === 0 ? 'base' : 'grade' }));
        g.append(texto(x0 - 8, y(v), formato(v), { ancora: 'end', classe: 'marca' }));
    }
    svg.append(g);
}

function margemEsquerda(min, max, formato) {
    return 12 + Math.max(...marcas(min, max, 4).map((v) => largura(formato(v), 11)));
}

function linhaReferencia(svg, { y, x0, x1, nome }) {
    svg.append(s('line', { x1: x0, x2: x1, y1: y, y2: y, class: 'referencia' }));
    svg.append(texto(x1 + 6, y, nome, { classe: 'rotulo-ref' }));
}

// ---------- Linhas ----------

// x: [números ou rótulos]; series: [{ nome, cor, valores, tracejado, marcadores: [índices] }];
// faixa: { li, ls, cor } (intervalo de previsão); referencias: [{ valor, nome }]
export function linhas(pai, opcoes) {
    const {
        x, series, faixa, referencias = [], formato = (v) => v, formatoX = (v) => v, rotuloX = formatoX,
        altura = 260, zeroNoEixo = false, rotuloFim = true, ...moldura
    } = opcoes;
    const { fig, area } = figura(pai, moldura);
    const todos = [...series.flatMap((se) => se.valores), ...(faixa ? [...faixa.li, ...faixa.ls] : []), ...referencias.map((r) => r.valor)]
        .filter((v) => v != null && Number.isFinite(v));
    let min = Math.min(...todos), max = Math.max(...todos);
    if (zeroNoEixo) min = Math.min(0, min);
    const folga = (max - min) * 0.06 || 1;
    if (!zeroNoEixo || min < 0) min -= folga;
    max += folga;
    [min, max] = [marcas(min, max, 4)[0], marcas(min, max, 4).at(-1)];

    montar(area, (svg, W, H) => {
        const comRotulo = series.filter((se) => !se.semRotulo);
        const fimMax = rotuloFim ? Math.max(...comRotulo.map((se) => largura(formato(se.valores.findLast((v) => v != null) ?? 0), 12))) + 14 : 10;
        const refMax = Math.max(0, ...referencias.map((r) => largura(r.nome, 11) + 10));
        const m = { e: margemEsquerda(min, max, formato), d: Math.max(fimMax, refMax), t: 12, b: 28 };
        const n = x.length;
        const px = escala(0, n - 1, m.e, W - m.d);
        const py = escala(min, max, H - m.b, m.t);
        eixoY(svg, { min, max, y: py, x0: m.e, x1: W - m.d, formato });
        const gx = s('g', { class: 'eixo' });
        for (const i of rotulosX(n, W - m.e - m.d, Math.max(...x.map((v) => largura(rotuloX(v), 11))))) {
            gx.append(texto(px(i), H - 10, rotuloX(x[i]), { ancora: 'middle', classe: 'marca' }));
        }
        svg.append(gx);

        if (faixa) {
            const pts = [];
            for (let i = 0; i < n; i++) if (faixa.li[i] != null) pts.push(`${px(i)},${py(faixa.ls[i])}`);
            for (let i = n - 1; i >= 0; i--) if (faixa.li[i] != null) pts.push(`${px(i)},${py(faixa.li[i])}`);
            svg.append(s('polygon', { points: pts.join(' '), class: 'faixa' }, { fill: faixa.cor }));
        }
        for (const r of referencias) linhaReferencia(svg, { y: py(r.valor), x0: m.e, x1: W - m.d, nome: r.nome });

        for (const se of series) {
            let d = '', aberto = false;
            se.valores.forEach((v, i) => {
                if (v == null) { aberto = false; return; }
                d += `${aberto ? 'L' : 'M'}${px(i)},${py(v)}`;
                aberto = true;
            });
            svg.append(s('path', { d, class: `linha${se.tracejado ? ' tracejada' : ''}` }, { stroke: se.cor }));
            for (const i of se.marcadores ?? []) {
                if (se.valores[i] != null) svg.append(s('circle', { cx: px(i), cy: py(se.valores[i]), r: 4, class: 'ponto' }, { fill: se.cor }));
            }
        }
        // Rótulo no fim de cada série (o valor mais recente), com ponto.
        if (rotuloFim) {
            const fins = comRotulo.map((se) => {
                const i = se.valores.findLastIndex((v) => v != null);
                return { se, i, y: py(se.valores[i]) };
            }).filter((f) => f.i >= 0).sort((a, b) => a.y - b.y);
            for (let k = 1; k < fins.length; k++) fins[k].ly = Math.max(fins[k].y, (fins[k - 1].ly ?? fins[k - 1].y) + 15);
            for (const f of fins) {
                svg.append(s('circle', { cx: px(f.i), cy: f.y, r: 4, class: 'ponto' }, { fill: f.se.cor }));
                svg.append(texto(px(f.i) + 8, f.ly ?? f.y, formato(f.se.valores[f.i]), { classe: 'rotulo-valor' }));
            }
        }

        const mira = s('line', { y1: m.t, y2: H - m.b, class: 'mira' });
        const pontos = series.map((se) => s('circle', { r: 4, class: 'ponto oculto' }, { fill: se.cor }));
        svg.append(mira, ...pontos);
        interagir(area, svg, {
            n, posicao: px, rotulo: moldura.titulo,
            destacar: (i) => {
                mira.classList.toggle('visivel', i != null);
                if (i == null) { pontos.forEach((p) => p.classList.add('oculto')); return; }
                mira.setAttribute('x1', px(i)); mira.setAttribute('x2', px(i));
                series.forEach((se, k) => {
                    const v = se.valores[i];
                    pontos[k].classList.toggle('oculto', v == null);
                    if (v != null) { pontos[k].setAttribute('cx', px(i)); pontos[k].setAttribute('cy', py(v)); }
                });
            },
            conteudo: (i) => ({
                titulo: formatoX(x[i]),
                linhas: [
                    ...series.filter((se) => se.valores[i] != null).map((se) => ({ cor: se.cor, nome: se.nome, valor: formato(se.valores[i]) })),
                    ...(faixa && faixa.li[i] != null ? [{ cor: faixa.cor, tipo: 'faixa', nome: faixa.nome ?? 'faixa de 80%', valor: `${formato(faixa.li[i])} a ${formato(faixa.ls[i])}` }] : []),
                ],
            }),
        });
    }, altura);
    return fig;
}

// ---------- Colunas ----------

// categorias: rótulos; valores: números (podem ser negativos); cores: cor única ou por coluna;
// intervalos: [{ i, li, ls }] (barras de erro da previsão); destacar: índices com o valor escrito.
export function colunas(pai, opcoes) {
    const {
        categorias, valores, cor = 'var(--s1)', cores, nome = 'Valor', formato = (v) => v, rotuloX = (v) => v,
        referencias = [], intervalos = [], rotular = 'ultimo', altura = 240, extraDica, ...moldura
    } = opcoes;
    const { fig, area } = figura(pai, moldura);
    const todos = [...valores, ...intervalos.flatMap((iv) => [iv.li, iv.ls]), ...referencias.map((r) => r.valor), 0].filter((v) => v != null);
    const mk = marcas(Math.min(...todos), Math.max(...todos), 4);
    const [min, max] = [mk[0], mk.at(-1)];
    const corDe = (i) => (cores ? cores[i] : cor);

    montar(area, (svg, W, H) => {
        const m = { e: margemEsquerda(min, max, formato), d: Math.max(12, ...referencias.map((r) => largura(r.nome, 11) + 10)), t: 18, b: 28 };
        const n = categorias.length;
        const banda = (W - m.e - m.d) / n;
        const bw = Math.max(2, Math.min(24, banda - 2));
        const cx = (i) => m.e + banda * (i + 0.5);
        const py = escala(min, max, H - m.b, m.t);
        eixoY(svg, { min, max, y: py, x0: m.e, x1: W - m.d, formato });
        const gx = s('g', { class: 'eixo' });
        for (const i of rotulosX(n, W - m.e - m.d, Math.max(...categorias.map((c) => largura(rotuloX(c), 11))))) {
            gx.append(texto(cx(i), H - 10, rotuloX(categorias[i]), { ancora: 'middle', classe: 'marca' }));
        }
        svg.append(gx);

        const marcasCol = valores.map((v, i) => {
            if (v == null) return null;
            const p = s('path', { d: caminhoColuna(cx(i) - bw / 2, bw, py(0), py(v)), class: 'coluna' }, { fill: corDe(i) });
            svg.append(p);
            return p;
        });
        for (const iv of intervalos) {
            const x = cx(iv.i);
            svg.append(s('path', { d: `M${x},${py(iv.li)}V${py(iv.ls)}M${x - 5},${py(iv.li)}H${x + 5}M${x - 5},${py(iv.ls)}H${x + 5}`, class: 'erro' }));
        }
        for (const r of referencias) linhaReferencia(svg, { y: py(r.valor), x0: m.e, x1: W - m.d, nome: r.nome });

        // Valor escrito só nas colunas escolhidas (a última, a maior ou uma lista).
        const validos = valores.map((v, i) => [v, i]).filter(([v]) => v != null);
        const escolhidos = rotular === 'ultimo' ? [validos.at(-1)?.[1]]
            : rotular === 'extremos' ? [validos.at(-1)?.[1], validos.reduce((a, b) => (b[0] > a[0] ? b : a), validos[0])?.[1]]
                : Array.isArray(rotular) ? rotular : [];
        for (const i of new Set(escolhidos.filter((i) => i != null))) {
            const v = valores[i];
            svg.append(texto(cx(i), v >= 0 ? py(v) - 9 : py(v) + 11, formato(v), { ancora: 'middle', classe: 'rotulo-valor' }));
        }

        interagir(area, svg, {
            n, posicao: cx, rotulo: moldura.titulo,
            destacar: (i) => marcasCol.forEach((p, k) => p?.classList.toggle('apagada', i != null && k !== i)),
            conteudo: (i) => ({
                titulo: rotuloX(categorias[i]),
                linhas: [
                    { cor: corDe(i), tipo: 'bloco', nome, valor: valores[i] == null ? '—' : formato(valores[i]) },
                    ...(intervalos.filter((iv) => iv.i === i).map((iv) => ({ cor: 'var(--tinta2)', nome: 'faixa de 80%', valor: `${formato(iv.li)} a ${formato(iv.ls)}` }))),
                    ...(extraDica ? extraDica(i) : []),
                ],
            }),
        });
    }, altura);
    return fig;
}

// ---------- Colunas empilhadas ----------

export function empilhadas(pai, opcoes) {
    const { categorias, series, formato = (v) => v, rotuloX = (v) => v, altura = 260, ...moldura } = opcoes;
    const { fig, area } = figura(pai, { legenda: series.map((se) => ({ nome: se.nome, cor: se.cor })), ...moldura });
    const totais = categorias.map((_, i) => series.reduce((a, se) => a + (se.valores[i] ?? 0), 0));
    const mk = marcas(0, Math.max(...totais), 4);
    const max = mk.at(-1);

    montar(area, (svg, W, H) => {
        const m = { e: margemEsquerda(0, max, formato), d: 12, t: 12, b: 28 };
        const n = categorias.length;
        const banda = (W - m.e - m.d) / n;
        const bw = Math.max(3, Math.min(24, banda - 2));
        const cx = (i) => m.e + banda * (i + 0.5);
        const py = escala(0, max, H - m.b, m.t);
        eixoY(svg, { min: 0, max, y: py, x0: m.e, x1: W - m.d, formato });
        const gx = s('g', { class: 'eixo' });
        for (const i of rotulosX(n, W - m.e - m.d, Math.max(...categorias.map((c) => largura(rotuloX(c), 11))))) {
            gx.append(texto(cx(i), H - 10, rotuloX(categorias[i]), { ancora: 'middle', classe: 'marca' }));
        }
        svg.append(gx);
        const grupos = categorias.map((_, i) => {
            const g = s('g', { class: 'pilha' });
            let acum = 0;
            const ultimo = series.findLastIndex((se) => (se.valores[i] ?? 0) > 0);
            series.forEach((se, k) => {
                const v = se.valores[i] ?? 0;
                if (v <= 0) return;
                const y0 = py(acum), y1 = py(acum + v);
                // 2 px de superfície entre segmentos: o de cima começa 2 px acima do de baixo.
                const base = acum > 0 ? y0 - 2 : y0;
                if (base - y1 > 0.5) {
                    g.append(k === ultimo
                        ? s('path', { d: caminhoColuna(cx(i) - bw / 2, bw, base, y1), class: 'coluna' }, { fill: se.cor })
                        : s('rect', { x: cx(i) - bw / 2, y: y1, width: bw, height: base - y1, class: 'coluna' }, { fill: se.cor }));
                }
                acum += v;
            });
            svg.append(g);
            return g;
        });
        interagir(area, svg, {
            n, posicao: cx, rotulo: moldura.titulo,
            destacar: (i) => grupos.forEach((g, k) => g.classList.toggle('apagada', i != null && k !== i)),
            conteudo: (i) => ({
                titulo: rotuloX(categorias[i]),
                linhas: [...series].reverse().map((se) => ({ cor: se.cor, tipo: 'bloco', nome: se.nome, valor: formato(se.valores[i] ?? 0) }))
                    .concat([{ cor: 'transparent', tipo: 'nenhum', nome: 'total', valor: formato(totais[i]) }]),
            }),
        });
    }, altura);
    return fig;
}

// ---------- Barras horizontais (ranking) ----------

// itens: [{ rotulo, valor, cor?, detalhe? }] já na ordem desejada.
export function barras(pai, opcoes) {
    const { itens, cor = 'var(--s1)', formato = (v) => v, nome = 'Valor', ...moldura } = opcoes;
    const linha = AJUSTE.linhaBarra;
    const altura = itens.length * linha + 8;
    const { fig, area } = figura(pai, moldura);
    const max = Math.max(...itens.map((i) => i.valor));

    montar(area, (svg, W) => {
        const rotMax = Math.min(W * 0.42, Math.max(...itens.map((i) => largura(i.rotulo, 12))) + 10);
        const valMax = Math.max(...itens.map((i) => largura(formato(i.valor), 12))) + 12;
        const px = escala(0, max, rotMax, W - valMax);
        const cy = (k) => 4 + k * linha + linha / 2;
        const marcasB = itens.map((it, k) => {
            const caber = Math.floor((rotMax - 10) / (12 * 0.58));
            const r = it.rotulo.length > caber ? `${it.rotulo.slice(0, caber - 1)}…` : it.rotulo;
            svg.append(texto(rotMax - 10, cy(k), r, { ancora: 'end', classe: 'rotulo' }));
            const esp = Math.min(16, linha - 8);
            const p = s('path', { d: caminhoBarra(rotMax, Math.max(rotMax + 2, px(it.valor)), cy(k) - esp / 2, esp), class: 'coluna' }, { fill: it.cor ?? cor });
            svg.append(p, texto(Math.max(rotMax + 2, px(it.valor)) + 6, cy(k), formato(it.valor), { classe: 'rotulo-valor' }));
            return p;
        });
        svg.append(s('line', { x1: rotMax, x2: rotMax, y1: 0, y2: altura, class: 'base' }));
        interagir(area, svg, {
            n: itens.length, eixo: 'y', posicao: cy, rotulo: moldura.titulo,
            destacar: (i) => marcasB.forEach((p, k) => p.classList.toggle('apagada', i != null && k !== i)),
            conteudo: (i) => ({
                titulo: itens[i].rotulo,
                linhas: [{ cor: itens[i].cor ?? cor, tipo: 'bloco', nome, valor: formato(itens[i].valor) }, ...(itens[i].detalhe ?? [])],
            }),
        });
    }, altura, { fixa: true });
    return fig;
}

// ---------- Pirâmide etária ----------

export function piramide(pai, opcoes) {
    const { faixas, esquerda, direita, formato = (v) => v, ...moldura } = opcoes;
    const linha = AJUSTE.linhaPiramide;
    const altura = faixas.length * linha + 30;
    const { fig, area } = figura(pai, { legenda: [esquerda, direita].map((l) => ({ nome: l.nome, cor: l.cor })), ...moldura });
    const max = Math.max(...esquerda.valores, ...direita.valores);

    montar(area, (svg, W, H) => {
        const meio = W / 2, col = 22;
        const pe = escala(0, max, meio - col, 8), pd = escala(0, max, meio + col, W - 8);
        // De cima para baixo: faixas mais velhas no topo.
        const ordem = faixas.map((_, i) => faixas.length - 1 - i);
        const cy = (k) => 6 + k * linha + linha / 2;
        const grupos = ordem.map((i, k) => {
            const g = s('g');
            const esp = linha - 3;
            g.append(s('path', { d: caminhoBarra(meio - col, pe(esquerda.valores[i]), cy(k) - esp / 2, esp, 3), class: 'coluna' }, { fill: esquerda.cor }));
            g.append(s('path', { d: caminhoBarra(meio + col, pd(direita.valores[i]), cy(k) - esp / 2, esp, 3), class: 'coluna' }, { fill: direita.cor }));
            if (k % 2 === 0) g.append(texto(meio, cy(k), faixas[i], { ancora: 'middle', classe: 'marca' }));
            svg.append(g);
            return g;
        });
        const ex = s('g', { class: 'eixo' });
        for (const v of marcas(0, max, 3).filter((v) => v > 0 && v <= max)) {
            ex.append(texto(pe(v), H - 8, formato(v), { ancora: 'middle', classe: 'marca' }));
            ex.append(texto(pd(v), H - 8, formato(v), { ancora: 'middle', classe: 'marca' }));
        }
        svg.append(ex);
        interagir(area, svg, {
            n: ordem.length, eixo: 'y', posicao: cy, rotulo: moldura.titulo,
            destacar: (k) => grupos.forEach((g, j) => g.classList.toggle('apagada', k != null && j !== k)),
            conteudo: (k) => {
                const i = ordem[k];
                return {
                    titulo: `${faixas[i]} anos`,
                    linhas: [
                        { cor: esquerda.cor, tipo: 'bloco', nome: esquerda.nome, valor: formato(esquerda.valores[i]) },
                        { cor: direita.cor, tipo: 'bloco', nome: direita.nome, valor: formato(direita.valores[i]) },
                    ],
                };
            },
        });
    }, altura, { fixa: true });
    return fig;
}

// ---------- Medidor (realizado até agora contra o projetado) ----------

// Barra fina: quanto do total projetado já foi realizado. Sem hover (é uma figura, não um gráfico).
export function medidor(pai, { rotulo, valor, total, cor = 'var(--s1)', formato }) {
    const caixa = el('div', 'medidor');
    const topo = el('div', 'medidor-topo');
    topo.append(el('span', null, rotulo), el('strong', null, `${formato(valor)} de ${formato(total)}`));
    const trilho = el('div', 'medidor-trilho');
    const enchido = el('div', 'medidor-valor');
    enchido.style.width = `${Math.min(100, (100 * valor) / total)}%`;
    enchido.style.background = cor;
    trilho.append(enchido);
    caixa.append(topo, trilho);
    pai.append(caixa);
    return caixa;
}
