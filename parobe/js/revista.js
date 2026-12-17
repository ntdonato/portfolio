// Edição em formato de revista: capa, sumário, uma matéria por tema e metodologia, diagramada em A4.
// O PDF sai da impressão do navegador ("Salvar como PDF"); com ?imprimir=1 a janela abre sozinha.
import { el, configurar } from './graficos.js';
import { carregarRelatorio, num, pct, reais, data, edicao, NIVEL } from './formato.js';
import { TEXTOS, chamadasDeCapa } from './textos.js';
import { desenhar, ORDEM, tabelaVencimentos } from './secoes.js';

const SVG = 'http://www.w3.org/2000/svg';
configurar({ altura: 0.6, linhaBarra: 20, linhaPiramide: 10 });  // gráficos mais baixos: uma matéria por folha
const alvo = document.getElementById('revista');
const status = document.getElementById('status');
const botao = document.getElementById('imprimir');

// ---------- Capa ----------

// Faixa decorativa da capa: a chuva de cada mês contra o normal (colunas sem eixo, só a forma).
function faixaDeChuva(r) {
    const meses = r.secoes.clima.mensal.filter((m) => m.completo).slice(-36);
    const W = 600, H = 120, meio = H / 2;
    // Raiz quadrada: um mês extremo (como maio de 2024) não achata todos os outros.
    const max = Math.sqrt(Math.max(...meses.map((m) => Math.abs(m.anomalia_chuva_pct))));
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('capa-faixa');
    const bw = W / meses.length;
    meses.forEach((m, i) => {
        const h = (Math.sqrt(Math.abs(m.anomalia_chuva_pct)) / max) * (meio - 4);
        const ret = document.createElementNS(SVG, 'rect');
        ret.setAttribute('x', i * bw + 2);
        ret.setAttribute('width', Math.max(2, bw - 4));
        ret.setAttribute('y', m.anomalia_chuva_pct >= 0 ? meio - h : meio);
        ret.setAttribute('height', Math.max(1, h));
        ret.setAttribute('rx', 2);
        ret.classList.add(m.anomalia_chuva_pct >= 0 ? 'acima' : 'abaixo');
        svg.append(ret);
    });
    return svg;
}

function capa(r) {
    const c = el('section', 'pagina capa');
    const topo = el('div', 'capa-topo');
    topo.append(el('span', null, 'Raio-X'), el('span', null, `Edição de ${edicao(r.gerado_em).toLowerCase()}`));
    const titulo = el('div', 'capa-titulo');
    titulo.append(el('p', 'capa-sobre', 'O retrato da cidade em dados públicos'), el('h1', null, r.municipio.nome));
    const pop = r.capa.indicadores.find((i) => i.id === 'populacao');
    titulo.append(el('p', 'capa-sub', `${num(pop?.valor)} moradores · Vale do Paranhana · ${r.municipio.uf}`));

    const chamadas = el('ul', 'capa-chamadas');
    for (const ch of chamadasDeCapa(r)) {
        const li = el('li');
        li.append(el('span', 'capa-tema', ch.tema), el('span', 'capa-texto', ch.texto));
        chamadas.append(li);
    }
    const rodape = el('div', 'capa-rodape');
    rodape.append(faixaDeChuva(r), el('p', null, 'Na faixa acima, a chuva de cada mês dos últimos três anos contra o normal: para cima, mais chuva; para baixo, menos.'));
    c.append(topo, titulo, chamadas, rodape);
    return c;
}

// ---------- Abertura: sumário, carta e números ----------

function abertura(r) {
    const p = el('section', 'pagina abertura');
    const cab = el('header', 'abertura-cab');
    cab.append(el('p', 'chamada', 'Nesta edição'));
    p.append(cab);

    const grade = el('div', 'abertura-grade');
    const sumario = el('ol', 'sumario');
    for (const [nome] of ORDEM) {
        const t = TEXTOS[nome](r.secoes[nome]);
        const li = el('li');
        li.append(el('span', 'sumario-tema', t.chamada), el('span', 'sumario-titulo', t.titulo));
        sumario.append(li);
    }
    const metod = el('li');
    metod.append(el('span', 'sumario-tema', 'Metodologia'), el('span', 'sumario-titulo', 'Como os números foram feitos'));
    sumario.append(metod);

    const carta = el('div', 'carta');
    carta.append(el('h2', null, 'Carta ao leitor'));
    carta.append(
        el('p', null, `Esta edição reúne o que os dados públicos dizem sobre ${r.municipio.nome} em ${data(r.gerado_em, true)}. `
            + 'Os números vêm direto das fontes oficiais (IBGE, Tesouro Nacional, TCE-RS, Ministério da Saúde, InfoDengue e Open-Meteo), '
            + 'coletados automaticamente toda semana.'),
        el('p', null, 'As previsões são estatísticas e vêm sempre com a margem de erro. Cada modelo só é publicado se, testado contra o passado, '
            + 'errar menos do que simplesmente repetir o último valor. Valores em reais estão corrigidos pela inflação quando indicado.'),
        el('p', 'assinatura', 'Raio-X de Parobé · natandonato.io/parobe'),
    );
    grade.append(sumario, carta);
    p.append(grade);

    p.append(el('h2', 'faixa-titulo', `${r.municipio.nome} em números`));
    const nums = el('div', 'numeros');
    for (const i of r.capa.indicadores) {
        const b = el('div', 'numero');
        const valor = i.unidade.startsWith('R$') ? reais(i.valor) : i.unidade.startsWith('%') ? pct(i.valor) : i.unidade === 'nota' ? num(i.valor, 1) : i.unidade === 'mm' ? `${num(i.valor)} mm` : num(i.valor);
        b.append(el('strong', null, valor), el('span', null, i.nome), el('small', null, /^\d{6}$/.test(i.periodo) ? `semana ${i.periodo.slice(4)}/${i.periodo.slice(0, 4)}` : i.periodo));
        nums.append(b);
    }
    p.append(nums);

    p.append(el('h2', 'faixa-titulo', 'Sinais de alerta'));
    const al = el('ul', 'alertas-revista');
    for (const a of r.capa.alertas) {
        const n = NIVEL[a.nivel] ?? NIVEL.amarelo;
        const li = el('li', `alerta-${a.nivel}`);
        const ic = el('span', 'alerta-icone', n.icone);
        ic.setAttribute('aria-hidden', 'true');
        const tx = el('div');
        tx.append(el('strong', null, `${a.tema} · ${n.nome}`), document.createTextNode(` ${a.texto}`));
        li.append(ic, tx);
        al.append(li);
    }
    p.append(al);
    return p;
}

// ---------- Matérias ----------

function materia(nome, r) {
    const t = TEXTOS[nome](r.secoes[nome]);
    const m = el('article', 'pagina materia');
    m.id = nome;
    const cab = el('header', 'materia-cab');
    cab.append(el('p', 'chamada', t.chamada), el('h2', null, t.titulo), el('p', 'linha-fina', t.linhaFina));
    m.append(cab);

    const corpo = el('div', 'materia-corpo');
    const texto = el('div', 'materia-texto');
    for (const p of t.paragrafos) texto.append(el('p', null, p));
    corpo.append(texto);
    if (t.destaque) {
        const dq = el('aside', 'olho');
        dq.append(el('strong', null, t.destaque.numero), el('span', null, t.destaque.texto));
        corpo.append(dq);
    }
    m.append(corpo);

    const graf = el('div', 'materia-graficos');
    m.append(graf);
    desenhar[nome](graf, r, { compacto: true });
    if (nome === 'compras') tabelaVencimentos(graf, r, 6);

    return m;
}

// ---------- Metodologia ----------

const NOMES_SERIE = {
    pib_per_capita: 'PIB per capita', ideb_anos_iniciais: 'IDEB anos iniciais', ideb_anos_finais: 'IDEB anos finais',
    receita_ano: 'Receita do ano', despesa_ano: 'Despesa do ano', dengue_semanal: 'Dengue semanal',
};

function metodologia(r) {
    const m = el('section', 'pagina materia metodologia');
    const cab = el('header', 'materia-cab');
    cab.append(el('p', 'chamada', 'Metodologia'), el('h2', null, 'Como os números foram feitos'));
    m.append(cab);
    const txt = el('div', 'materia-texto');
    const mt = r.metodologia;
    txt.append(
        el('p', null, `Previsões. ${mt.previsoes.regra} Cada previsão traz um intervalo de 80%: em oito de cada dez casos, o valor real deve cair dentro dele.`),
        el('p', null, `Inflação. Valores corrigidos pelo ${mt.correcao_monetaria.indice}. ${mt.correcao_monetaria.regra}`),
        el('p', null, `Privacidade. ${mt.lgpd}`),
        el('p', null, `Código aberto. Todo o processo, da coleta ao relatório, está em ${mt.repositorio}.`),
    );
    m.append(txt);

    // Tabela das previsões publicadas, com o erro no teste retroativo.
    const prevs = [
        ['pib_per_capita', r.secoes.economia.previsao_pib_per_capita],
        ['ideb_anos_iniciais', r.secoes.educacao.previsao_ideb.anos_iniciais],
        ['ideb_anos_finais', r.secoes.educacao.previsao_ideb.anos_finais],
        ['receita_ano', r.secoes.financas.ano_corrente?.previsao_receita],
        ['despesa_ano', r.secoes.financas.ano_corrente?.previsao_despesa],
        ['dengue_semanal', r.secoes.saude.dengue.previsao],
    ].filter(([, p]) => p);
    const caixa = el('div', 'grafico grafico-largo');
    caixa.append(el('h3', null, 'Previsões desta edição'));
    const t = el('table', 'tabela-dados');
    const th = el('thead');
    const h = el('tr');
    for (const c of ['Série', 'Modelo escolhido', 'Último dado', 'Erro médio no teste', 'Erro da linha de base', 'Acerto da faixa de 80%']) h.append(el('th', null, c));
    th.append(h);
    t.append(th);
    const tb = el('tbody');
    const fmt = (s, v) => (v == null ? '—' : ['receita_ano', 'despesa_ano', 'pib_per_capita'].includes(s) ? reais(v) : num(v, 2));
    for (const [s, p] of prevs) {
        const tr = el('tr');
        const tr2 = p.teste_retroativo;
        tr.append(el('td', null, NOMES_SERIE[s]), el('td', null, p.modelo), el('td', null, p.ultimo_dado),
            el('td', 'num', fmt(s, tr2.mae)), el('td', 'num', fmt(s, tr2.mae_linha_de_base)), el('td', 'num', tr2.cobertura_80 == null ? '—' : pct(100 * tr2.cobertura_80, 0)));
        tb.append(tr);
    }
    t.append(tb);
    caixa.append(t);
    m.append(caixa);

    const notas = el('div', 'materia-notas notas-secoes');
    for (const [nome, rotulo] of ORDEM) {
        const ns = r.secoes[nome].notas ?? [];
        if (!ns.length) continue;
        const p = el('p');
        p.append(el('strong', null, `${rotulo}. `), document.createTextNode(ns.join(' ')));
        notas.append(p);
    }
    m.append(notas);

    const fontes = el('div', 'materia-notas');
    fontes.append(el('strong', null, 'Fontes e datas de coleta. '),
        document.createTextNode(`${mt.fontes.map((f) => `${f.fonte} (${data(f.coletado_em)})`).join(' · ')}. Edição gerada em ${data(r.gerado_em, true)}.`));
    m.append(fontes);
    return m;
}

// ---------- Montagem ----------

try {
    const r = await carregarRelatorio();
    document.title = `Raio-X de ${r.municipio.nome} — ${edicao(r.gerado_em).toLowerCase()}`;  // vira o nome sugerido do PDF
    alvo.append(capa(r), abertura(r));
    for (const [nome] of ORDEM) {
        try { alvo.append(materia(nome, r)); } catch (e) { console.error(`matéria ${nome}:`, e); }
    }
    alvo.append(metodologia(r));

    status.textContent = `Edição de ${edicao(r.gerado_em).toLowerCase()}, com dados até ${data(r.gerado_em, true)}. Na janela de impressão, escolha "Salvar como PDF".`;
    botao.disabled = false;
    botao.addEventListener('click', () => window.print());
    if (new URLSearchParams(location.search).has('imprimir')) {
        await document.fonts?.ready;
        setTimeout(() => window.print(), 700);  // espera os gráficos terminarem de desenhar
    }
} catch (e) {
    console.error(e);
    status.textContent = 'Não foi possível carregar os dados agora. Tente de novo em alguns minutos.';
}
