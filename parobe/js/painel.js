// Painel do Raio-X de Parobé: lê dados/relatorio.json e monta resumo, seções e metodologia.
import { el } from './graficos.js';
import { carregarRelatorio, num, pct, reais, data, NIVEL } from './formato.js';
import { TEXTOS } from './textos.js';
import { desenhar, ORDEM, tabelaVencimentos } from './secoes.js';

document.getElementById('ano').textContent = new Date().getFullYear();

// Valor de um indicador da capa no formato da sua unidade.
function valorIndicador(i) {
    if (i.valor == null) return '—';
    if (i.unidade.startsWith('R$')) return reais(i.valor);
    if (i.unidade.startsWith('%')) return pct(i.valor);
    if (i.unidade === 'nota') return num(i.valor, 1);
    if (i.unidade === 'mm') return `${num(i.valor)} mm`;
    return num(i.valor);
}

function legendaIndicador(i) {
    if (i.unidade.startsWith('R$ de')) return `${i.periodo} · em ${i.unidade}`;
    if (i.unidade.startsWith('%')) return `${i.periodo} · ${i.unidade.replace('% ', '')}`;
    return /^\d{6}$/.test(i.periodo) ? `semana ${i.periodo.slice(4)}/${i.periodo.slice(0, 4)}` : i.periodo;
}

function resumo(r) {
    const alertas = document.getElementById('alertas');
    for (const a of r.capa.alertas) {
        const n = NIVEL[a.nivel] ?? NIVEL.amarelo;
        const item = el('div', `alerta alerta-${a.nivel}`);
        const icone = el('span', 'alerta-icone', n.icone);
        icone.setAttribute('aria-hidden', 'true');
        const corpo = el('div');
        corpo.append(el('strong', null, `${a.tema} · ${n.nome}`), el('p', null, a.texto));
        item.append(icone, corpo);
        alertas.append(item);
    }

    const grade = document.getElementById('indicadores');
    for (const i of r.capa.indicadores) {
        const c = el('article', 'indicador');
        c.append(el('h3', null, i.nome), el('p', 'indicador-valor', valorIndicador(i)), el('p', 'indicador-legenda', legendaIndicador(i)));
        if (i.variacao_pct != null) {
            const sobe = i.variacao_pct > 0;
            // Comparação com uma referência (a chuva contra o normal) não é boa nem ruim: fica neutra.
            const classe = i.comparacao ? '' : sobe ? 'sobe' : i.variacao_pct < 0 ? 'desce' : '';
            const d = el('p', `indicador-delta ${classe}`,
                `${sobe ? '▲' : i.variacao_pct < 0 ? '▼' : '■'} ${pct(Math.abs(i.variacao_pct))} ${i.comparacao ? `vs. ${i.comparacao}` : 'vs. período anterior'}`);
            c.append(d);
        }
        grade.append(c);
    }
}

function secao(nome, rotulo, r) {
    const t = TEXTOS[nome](r.secoes[nome]);
    const sec = el('section', 'secao');
    sec.id = nome;
    const cab = el('header', 'secao-cab');
    const titulos = el('div');
    titulos.append(el('p', 'sobretitulo', t.chamada), el('h2', null, t.titulo), el('p', 'secao-fina', t.linhaFina));
    cab.append(titulos);
    if (t.destaque) {
        const dq = el('div', 'destaque');
        dq.append(el('strong', null, t.destaque.numero), el('span', null, t.destaque.texto));
        cab.append(dq);
    }
    sec.append(cab);

    const analise = el('details', 'analise');
    analise.append(el('summary', null, 'Ler a análise'));
    for (const p of t.paragrafos) analise.append(el('p', null, p));
    const notas = r.secoes[nome].notas ?? [];
    if (notas.length) {
        const ul = el('ul', 'notas');
        for (const n of notas) ul.append(el('li', null, n));
        analise.append(ul);
    }
    sec.append(analise);

    const grade = el('div', 'grade-graficos');
    sec.append(grade);
    document.getElementById('painel').append(sec);
    desenhar[nome](grade, r);
    if (nome === 'compras') tabelaVencimentos(grade, r);

    const aba = el('a', null, rotulo);
    aba.href = `#${nome}`;
    document.getElementById('abas').append(aba);
}

function metodologia(r) {
    const m = r.metodologia;
    const alvo = document.getElementById('metodologia');
    alvo.append(el('h2', null, 'Como os dados são feitos'));
    const lista = el('ul', 'metodo');
    lista.append(
        el('li', null, `Previsões: ${m.previsoes.regra}`),
        el('li', null, `Valores corrigidos pelo ${m.correcao_monetaria.indice}. ${m.correcao_monetaria.regra}`),
        el('li', null, `Privacidade: ${m.lgpd}`),
        el('li', null, `Fontes atualizadas em: ${m.fontes.map((f) => `${f.fonte} (${data(f.coletado_em)})`).join(', ')}.`),
    );
    alvo.append(lista);
}

// Destaca a aba da seção visível.
function seguirAbas() {
    const abas = [...document.querySelectorAll('#abas a')];
    const obs = new IntersectionObserver((entradas) => {
        for (const e of entradas) {
            if (!e.isIntersecting) continue;
            for (const a of abas) a.classList.toggle('ativa', a.hash === `#${e.target.id}`);
        }
    }, { rootMargin: '-30% 0px -60% 0px' });
    for (const s of document.querySelectorAll('.secao')) obs.observe(s);
}

try {
    const r = await carregarRelatorio();
    document.getElementById('atualizado').textContent = `Atualizado em ${data(r.gerado_em, true)} · ${r.municipio.nome}/${r.municipio.uf}`;
    resumo(r);
    for (const [nome, rotulo] of ORDEM) {
        try { secao(nome, rotulo, r); } catch (e) { console.error(`seção ${nome}:`, e); }
    }
    metodologia(r);
    seguirAbas();
} catch (e) {
    console.error(e);
    document.getElementById('atualizado').textContent = 'Não foi possível carregar os dados agora. Tente de novo em alguns minutos.';
    document.getElementById('gerar-pdf').classList.add('desativado');
}
