// Gráficos de cada seção do Raio-X, usados pelo painel e pela revista.
// desenhar[secao](alvo, relatorio) anexa as figuras em `alvo`.
import { linhas, colunas, empilhadas, barras, piramide, medidor, el } from './graficos.js';
import { num, pct, reais, eixo, eixoReais, eixoPct, mesCurto, semana, semanaCurta, COR } from './formato.js';

const FONTE = {
    ibge: 'Fonte: IBGE.',
    siconfi: 'Fonte: Tesouro Nacional, SICONFI (RREO). Valores corrigidos pelo IPCA.',
    tce: 'Fonte: TCE-RS, LicitaCon.',
    dengue: 'Fonte: InfoDengue (Fiocruz/FGV).',
    clima: 'Fonte: Open-Meteo, reanálise ERA5 (ECMWF).',
    inep: 'Fonte: INEP, via IBGE.',
};
const linhasTabela = (xs, fn) => xs.map(fn);

function populacao(alvo, r, { compacto = false } = {}) {
    const p = r.secoes.populacao;
    const sp = p.serie_populacao;
    linhas(alvo, {
        titulo: 'Moradores de Parobé',
        subtitulo: 'Estimativas anuais do IBGE; os pontos são os Censos.',
        x: sp.map((d) => d.ano), formatoX: String,
        series: [{ nome: 'População', cor: COR.s1, valores: sp.map((d) => d.valor), marcadores: sp.flatMap((d, i) => (d.tipo === 'censo' ? [i] : [])) }],
        formato: (v) => num(v), fonte: FONTE.ibge,
        tabela: { colunas: ['Ano', 'População', 'Tipo'], linhas: linhasTabela(sp, (d) => [d.ano, num(d.valor), d.tipo]) },
    });
    piramide(alvo, {
        titulo: 'Pirâmide etária, Censo 2022',
        subtitulo: 'Moradores por faixa de idade e sexo.',
        faixas: p.piramide_2022.map((f) => f.faixa),
        esquerda: { nome: 'Homens', cor: COR.s1, valores: p.piramide_2022.map((f) => f.homens) },
        direita: { nome: 'Mulheres', cor: COR.s2, valores: p.piramide_2022.map((f) => f.mulheres) },
        formato: (v) => num(v), fonte: FONTE.ibge,
        tabela: { colunas: ['Faixa', 'Homens', 'Mulheres'], linhas: linhasTabela(p.piramide_2022, (f) => [f.faixa, num(f.homens), num(f.mulheres)]) },
    });
    if (compacto) return;  // na revista, dois gráficos por matéria nesta seção
    linhas(alvo, {
        titulo: 'Veículos para cada 100 moradores',
        subtitulo: 'Frota registrada no Detran.',
        x: p.frota.map((f) => f.ano), formatoX: String,
        series: [{ nome: 'Veículos por 100 hab.', cor: COR.s1, valores: p.frota.map((f) => f.por_100_hab) }],
        formato: (v) => num(v, 1), fonte: 'Fonte: IBGE (Senatran).',
        tabela: { colunas: ['Ano', 'Frota', 'Por 100 hab.'], linhas: linhasTabela(p.frota, (f) => [f.ano, num(f.total), num(f.por_100_hab, 1)]) },
    });
}

function economia(alvo, r) {
    const e = r.secoes.economia;
    const pc = e.pib_per_capita_ibge;
    linhas(alvo, {
        titulo: 'PIB por habitante',
        subtitulo: 'Corrigido pela inflação, em reais de hoje.',
        x: pc.map((d) => d.ano), formatoX: String,
        series: [{ nome: 'PIB per capita', cor: COR.s1, valores: pc.map((d) => d.valor_real) }],
        formato: (v) => reais(v), fonte: FONTE.ibge,
        tabela: { colunas: ['Ano', 'Nominal', 'Corrigido'], linhas: linhasTabela(pc, (d) => [d.ano, reais(d.valor), reais(d.valor_real)]) },
    });
    // Setores em valores reais: aplica a cada setor o fator de correção do total do ano.
    const va = e.valor_adicionado;
    const real = (l, k) => (l[k] == null ? null : (l[k] * l.total_real) / l.total);
    const SETORES = [['industria', 'Indústria', COR.s1], ['servicos', 'Serviços', COR.s2], ['administracao_publica', 'Administração pública', COR.s3], ['agropecuaria', 'Agropecuária', COR.s4]];
    empilhadas(alvo, {
        titulo: 'De onde vem a riqueza',
        subtitulo: 'Valor adicionado por setor, corrigido pela inflação.',
        categorias: va.map((l) => l.ano), rotuloX: String,
        series: SETORES.map(([k, nome, cor]) => ({ nome, cor, valores: va.map((l) => real(l, k)) })),
        formato: (v) => reais(v), fonte: FONTE.ibge,
        tabela: { colunas: ['Ano', ...SETORES.map((s) => s[1]), 'Indústria (%)'], linhas: linhasTabela(va, (l) => [l.ano, ...SETORES.map(([k]) => reais(real(l, k))), pct(l.industria_pct)]) },
    });
    const emp = e.emprego_formal.filter((d) => d.pessoal_ocupado != null);
    linhas(alvo, {
        titulo: 'Pessoas ocupadas em empresas',
        subtitulo: 'Cadastro Central de Empresas (CEMPRE).',
        x: emp.map((d) => d.ano), formatoX: String,
        series: [{ nome: 'Pessoal ocupado', cor: COR.s1, valores: emp.map((d) => d.pessoal_ocupado) }],
        formato: (v) => num(v), fonte: FONTE.ibge,
        tabela: { colunas: ['Ano', 'Empresas', 'Pessoal ocupado', 'Assalariados', 'Salário médio (SM)'], linhas: linhasTabela(emp, (d) => [d.ano, num(d.empresas), num(d.pessoal_ocupado), num(d.assalariados), num(d.salario_medio_sm, 1)]) },
    });
}

function financas(alvo, r, { compacto = false } = {}) {
    const f = r.secoes.financas;
    const ac = f.ano_corrente;
    if (ac?.previsao_receita) {
        const caixa = el('div', 'grafico grafico-medidores');
        const cab = el('header', 'grafico-cab');
        cab.append(el('h3', null, `${ac.ano} até o ${ac.bimestre}º bimestre`), el('p', 'grafico-sub', 'Realizado até agora contra o total projetado para o ano.'));
        caixa.append(cab);
        medidor(caixa, { rotulo: 'Receita', valor: ac.receita_ate_agora, total: ac.previsao_receita.valores[0].valor, cor: COR.s1, formato: (v) => reais(v) });
        medidor(caixa, { rotulo: 'Despesa empenhada', valor: ac.despesa_empenhada_ate_agora, total: ac.previsao_despesa.valores[0].valor, cor: COR.s2, formato: (v) => reais(v) });
        caixa.append(el('p', 'grafico-fonte', `Projeção pela fração do ano que costuma estar realizada no ${ac.bimestre}º bimestre. Valores nominais de ${ac.ano}.`));
        alvo.append(caixa);
    }
    linhas(alvo, {
        titulo: 'Receita e despesa por ano',
        subtitulo: 'Corrigidas pela inflação. Despesa empenhada.',
        legenda: [{ nome: 'Receita', cor: COR.s1, tipo: 'linha' }, { nome: 'Despesa', cor: COR.s2, tipo: 'linha' }],
        x: f.anual.map((a) => a.ano), formatoX: String,
        series: [
            { nome: 'Receita', cor: COR.s1, valores: f.anual.map((a) => a.receita_real) },
            { nome: 'Despesa', cor: COR.s2, valores: f.anual.map((a) => a.despesa_empenhada_real) },
        ],
        formato: (v) => reais(v), fonte: FONTE.siconfi,
        tabela: { colunas: ['Ano', 'Receita', 'Despesa', 'Resultado'], linhas: linhasTabela(f.anual, (a) => [a.ano, reais(a.receita_real), reais(a.despesa_empenhada_real), reais(a.resultado_real)]) },
    });
    const fn = f.despesa_por_funcao.funcoes.slice(0, 8);
    barras(alvo, {
        titulo: `Para onde foi o dinheiro em ${f.despesa_por_funcao.ano}`,
        subtitulo: 'Despesa liquidada por área, em % do total.',
        itens: fn.map((x) => ({ rotulo: x.funcao, valor: x.pct, detalhe: [{ cor: 'transparent', tipo: 'nenhum', nome: 'valor', valor: reais(x.valor) }] })),
        nome: 'Parte da despesa', formato: (v) => pct(v, 0), fonte: 'Fonte: Tesouro Nacional, SICONFI (RREO Anexo 02).',
        tabela: { colunas: ['Área', 'Valor', '%'], linhas: linhasTabela(f.despesa_por_funcao.funcoes, (x) => [x.funcao, reais(x.valor), pct(x.pct)]) },
    });
    if (compacto) return;  // na revista, o texto da matéria já traz esses percentuais
    linhas(alvo, {
        titulo: 'Saúde e educação na despesa',
        subtitulo: 'Fatia da despesa liquidada. Não é o cálculo dos mínimos constitucionais.',
        legenda: [{ nome: 'Educação', cor: COR.s1, tipo: 'linha' }, { nome: 'Saúde', cor: COR.s2, tipo: 'linha' }],
        x: f.saude_educacao_pct.map((a) => a.ano), formatoX: String,
        series: [
            { nome: 'Educação', cor: COR.s1, valores: f.saude_educacao_pct.map((a) => a.educacao_pct) },
            { nome: 'Saúde', cor: COR.s2, valores: f.saude_educacao_pct.map((a) => a.saude_pct) },
        ],
        zeroNoEixo: true, formato: (v) => pct(v, 0), fonte: FONTE.siconfi,
        tabela: { colunas: ['Ano', 'Educação', 'Saúde'], linhas: linhasTabela(f.saude_educacao_pct, (a) => [a.ano, pct(a.educacao_pct), pct(a.saude_pct)]) },
    });
}

// Modalidades agrupadas em quatro (o limite de cores que se distinguem bem lado a lado).
const GRUPOS_COMPRA = [
    ['Licitação', ['Pregão', 'Concorrência e tomada de preços', 'Leilão'], COR.s1],
    ['Dispensa', ['Dispensa'], COR.s2],
    ['Inexigibilidade', ['Inexigibilidade'], COR.s3],
    ['Outras', ['Credenciamento e chamadas públicas', 'Adesão a ata de outro órgão', 'Outras'], COR.s4],
];

function compras(alvo, r, { compacto = false } = {}) {
    const c = r.secoes.compras;
    const pa = c.por_ano;
    const hist = pa.slice(0, -1);
    const media = hist.reduce((s, a) => s + a.sem_licitacao_pct, 0) / hist.length;
    colunas(alvo, {
        titulo: 'Contratado sem licitação',
        subtitulo: 'Dispensa e inexigibilidade, em % do valor contratado no ano.',
        categorias: pa.map((a) => a.ano), rotuloX: String,
        valores: pa.map((a) => a.sem_licitacao_pct), nome: 'Sem licitação',
        referencias: [{ valor: media, nome: `média ${pct(media, 0)}` }],
        formato: (v) => pct(v, 0), rotular: 'ultimo', fonte: FONTE.tce,
        extraDica: (i) => (pa[i].maior_contratacao_direta ? [{ cor: 'transparent', tipo: 'nenhum', nome: `maior: ${pa[i].maior_contratacao_direta.fornecedor}`, valor: reais(pa[i].maior_contratacao_direta.valor) }] : []),
        tabela: { colunas: ['Ano', 'Contratos', 'Valor', 'Sem licitação (%)', 'Maior contratado direto'], linhas: linhasTabela(pa, (a) => [a.ano, num(a.contratos), reais(a.valor), pct(a.sem_licitacao_pct), a.maior_contratacao_direta?.fornecedor]) },
    });
    empilhadas(alvo, {
        titulo: 'Valor contratado por forma de compra',
        subtitulo: 'Contratos da Prefeitura assinados em cada ano (valores nominais).',
        categorias: pa.map((a) => a.ano), rotuloX: String,
        series: GRUPOS_COMPRA.map(([nome, chaves, cor]) => ({ nome, cor, valores: pa.map((a) => chaves.reduce((s, k) => s + (a.por_grupo[k] ?? 0), 0)) })),
        formato: (v) => reais(v), fonte: FONTE.tce,
        tabela: { colunas: ['Ano', ...GRUPOS_COMPRA.map((g) => g[0])], linhas: linhasTabela(pa, (a) => [a.ano, ...GRUPOS_COMPRA.map(([, ch]) => reais(ch.reduce((s, k) => s + (a.por_grupo[k] ?? 0), 0)))]) },
    });
    barras(alvo, {
        titulo: `Maiores fornecedores, ${c.fornecedores.periodo}`,
        subtitulo: 'Parte do valor contratado pela Prefeitura no período.',
        itens: c.fornecedores.top10.slice(0, compacto ? 8 : 10).map((x) => ({
            rotulo: x.nome, valor: x.pct,
            detalhe: [{ cor: 'transparent', tipo: 'nenhum', nome: `${num(x.contratos)} contrato(s)`, valor: reais(x.valor) }],
        })),
        nome: 'Parte do valor', formato: (v) => pct(v, 1), fonte: FONTE.tce,
        tabela: { colunas: ['Fornecedor', 'Contratos', 'Valor', '%'], linhas: linhasTabela(c.fornecedores.top10, (x) => [x.nome, num(x.contratos), reais(x.valor), pct(x.pct)]) },
    });
}

// Tabela de contratos que vencem em 90 dias (os de maior valor).
export function tabelaVencimentos(alvo, r, limite = 10) {
    const v = [...r.secoes.compras.vencendo_90_dias].sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0)).slice(0, limite);
    if (!v.length) return;
    const caixa = el('div', 'grafico grafico-largo');
    const cab = el('header', 'grafico-cab');
    cab.append(el('h3', null, 'Contratos que vencem nos próximos 90 dias'),
        el('p', 'grafico-sub', `Os ${v.length} de maior valor, de ${r.secoes.compras.vencendo_90_dias.length} no total.`));
    caixa.append(cab);
    const env = el('div', 'tabela-rolagem');
    const t = el('table', 'tabela-dados');
    const h = el('tr');
    for (const c of ['Vence em', 'Órgão', 'Fornecedor', 'Objeto', 'Valor']) h.append(el('th', null, c));
    const thead = el('thead');
    thead.append(h);
    t.append(thead);
    const tb = el('tbody');
    for (const c of v) {
        const tr = el('tr');
        tr.append(el('td', 'nowrap', `${c.dias} dias`), el('td', null, c.orgao), el('td', null, c.fornecedor ?? '—'), el('td', 'objeto', c.objeto), el('td', 'num nowrap', reais(c.valor)));
        tb.append(tr);
    }
    t.append(tb);
    env.append(t);
    caixa.append(env, el('p', 'grafico-fonte', `${FONTE.tce} A data é a do contrato original; aditivos de prazo não são considerados.`));
    alvo.append(caixa);
}

function saude(alvo, r, { compacto = false } = {}) {
    const sd = r.secoes.saude;
    const d = sd.dengue;
    const sem = d.semanal.slice(compacto ? -52 : -104);
    const prev = d.previsao?.valores ?? [];
    const cats = [...sem.map((x) => x.semana), ...prev.map((p) => Number(p.alvo))];
    colunas(alvo, {
        titulo: 'Casos de dengue por semana',
        subtitulo: `Últimas ${sem.length} semanas e a previsão das próximas ${prev.length}.`,
        legenda: [{ nome: 'Casos', cor: COR.s1 }, ...(prev.length ? [{ nome: 'Previsão (com faixa de 80%)', cor: COR.neutra }] : [])],
        categorias: cats, rotuloX: semanaCurta,
        valores: [...sem.map((x) => x.casos), ...prev.map((p) => p.valor)],
        cores: [...sem.map(() => COR.s1), ...prev.map(() => COR.neutra)],
        intervalos: prev.map((p, k) => ({ i: sem.length + k, li: p.li80, ls: p.ls80 })),
        nome: 'Casos', formato: (v) => num(v), rotular: 'extremos', fonte: FONTE.dengue,
        extraDica: (i) => (i < sem.length ? [{ cor: 'transparent', tipo: 'nenhum', nome: 'nível de alerta', valor: String(sem[i].nivel_alerta ?? '—') }] : [{ cor: 'transparent', tipo: 'nenhum', nome: 'previsão', valor: d.previsao.modelo }]),
        tabela: { colunas: ['Semana', 'Casos', 'Nível', 'Chuva (mm)'], linhas: [...linhasTabela(sem, (x) => [semana(x.semana), num(x.casos), x.nivel_alerta, num(x.chuva_mm)]), ...linhasTabela(prev, (p) => [`${semana(p.alvo)} (previsão)`, `${num(p.valor)} (${num(p.li80)} a ${num(p.ls80)})`, '', ''])] },
    });
    colunas(alvo, {
        titulo: 'Chuva por semana',
        subtitulo: 'As mesmas semanas do gráfico da dengue: a chuva forma criadouros do mosquito.',
        categorias: sem.map((x) => x.semana), rotuloX: semanaCurta,
        valores: sem.map((x) => x.chuva_mm), nome: 'Chuva', cor: COR.s1,
        formato: (v) => `${num(v)} mm`, rotular: 'extremos', fonte: FONTE.clima,
    });
    colunas(alvo, {
        titulo: 'Casos de dengue por ano',
        categorias: d.por_ano.map((a) => a.ano), rotuloX: String,
        valores: d.por_ano.map((a) => a.casos), nome: 'Casos',
        formato: (v) => num(v), rotular: 'extremos', fonte: FONTE.dengue,
        extraDica: (i) => [{ cor: 'transparent', tipo: 'nenhum', nome: 'semanas em alerta', valor: String(d.por_ano[i].semanas_em_alerta) }],
        tabela: { colunas: ['Ano', 'Casos', 'Semanas em alerta'], linhas: linhasTabela(d.por_ano, (a) => [a.ano, num(a.casos), a.semanas_em_alerta]) },
    });
    barras(alvo, {
        titulo: 'Estabelecimentos de saúde por tipo',
        subtitulo: 'Cadastro nacional (CNES).',
        itens: sd.por_tipo.slice(0, 8).map((t) => ({ rotulo: t.tipo, valor: t.qtd, detalhe: [{ cor: 'transparent', tipo: 'nenhum', nome: 'atendem pelo SUS', valor: num(t.sus) }] })),
        nome: 'Estabelecimentos', formato: (v) => num(v), fonte: 'Fonte: Ministério da Saúde, CNES.',
        tabela: { colunas: ['Tipo', 'Total', 'SUS'], linhas: linhasTabela(sd.por_tipo, (t) => [t.tipo, num(t.qtd), num(t.sus)]) },
    });
}

function clima(alvo, r, { compacto = false } = {}) {
    const cl = r.secoes.clima;
    const meses = cl.mensal.filter((m) => m.completo).slice(compacto ? -12 : -24);
    colunas(alvo, {
        titulo: 'Chuva do mês contra o normal',
        subtitulo: `Diferença para a média de ${cl.normal.periodo} do mesmo mês.`,
        legenda: [{ nome: 'Acima do normal', cor: COR.acima }, { nome: 'Abaixo do normal', cor: COR.abaixo }],
        categorias: meses.map((m) => m.periodo), rotuloX: mesCurto,
        valores: meses.map((m) => m.anomalia_chuva_pct),
        cores: meses.map((m) => (m.anomalia_chuva_pct >= 0 ? COR.acima : COR.abaixo)),
        nome: 'Diferença', formato: (v) => `${v > 0 ? '+' : ''}${num(v, 0)}%`, rotular: 'extremos', fonte: FONTE.clima,
        extraDica: (i) => [{ cor: 'transparent', tipo: 'nenhum', nome: `choveu (normal ${num(meses[i].chuva_normal_mm)} mm)`, valor: `${num(meses[i].chuva_mm)} mm` }],
        tabela: { colunas: ['Mês', 'Chuva (mm)', 'Normal (mm)', 'Diferença', 'Temp. média'], linhas: linhasTabela(meses, (m) => [mesCurto(m.periodo), num(m.chuva_mm), num(m.chuva_normal_mm), pct(m.anomalia_chuva_pct, 0), `${num(m.temp_med, 1)} °C`]) },
    });
    // Reta de tendência ajustada aqui mesmo (mínimos quadrados) sobre as médias anuais.
    const an = cl.anual;
    const xs = an.map((a) => a.ano), ys = an.map((a) => a.temp_med);
    const mx = xs.reduce((s, x) => s + x, 0) / xs.length, my = ys.reduce((s, y) => s + y, 0) / ys.length;
    const b = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    linhas(alvo, {
        titulo: 'Temperatura média anual',
        subtitulo: `Tendência de ${num(10 * b, 1)} °C por década desde ${xs[0]}.`,
        legenda: [{ nome: 'Média do ano', cor: COR.s1, tipo: 'linha' }, { nome: 'Tendência', cor: COR.neutra, tipo: 'tracejada' }],
        x: xs, formatoX: String,
        series: [
            { nome: 'Média do ano', cor: COR.s1, valores: ys },
            { nome: 'Tendência', cor: COR.neutra, tracejado: true, valores: xs.map((x) => my + b * (x - mx)) },
        ],
        rotuloFim: false, formato: (v) => `${num(v, 1)} °C`, fonte: FONTE.clima,
        tabela: { colunas: ['Ano', 'Temp. média', 'Chuva (mm)', 'Dias ≥ 35 °C', 'Dias ≥ 50 mm'], linhas: linhasTabela(an, (a) => [a.ano, `${num(a.temp_med, 1)} °C`, num(a.chuva_mm), a.dias_acima_35c, a.dias_chuva_50mm]) },
    });
    colunas(alvo, {
        titulo: 'Dias com máxima de 35 °C ou mais',
        categorias: an.map((a) => a.ano), rotuloX: String,
        valores: an.map((a) => a.dias_acima_35c), nome: 'Dias', cor: COR.s2,
        formato: (v) => num(v), rotular: 'extremos', fonte: FONTE.clima,
    });
    const nm = cl.normal.meses;
    const NOMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    colunas(alvo, {
        titulo: 'O ano típico de chuva',
        subtitulo: `Média de cada mês em ${cl.normal.periodo}; as hastes mostram o intervalo de 8 em cada 10 anos.`,
        categorias: nm.map((m) => NOMES[m.mes - 1]),
        valores: nm.map((m) => m.chuva_mm), nome: 'Chuva normal',
        intervalos: nm.map((m, i) => ({ i, li: m.chuva_p10, ls: m.chuva_p90 })),
        formato: (v) => `${num(v)} mm`, rotular: [], fonte: FONTE.clima,
        tabela: { colunas: ['Mês', 'Chuva normal (mm)', '10% dos anos abaixo de', '10% dos anos acima de', 'Temp. média'], linhas: linhasTabela(nm, (m) => [NOMES[m.mes - 1], num(m.chuva_mm), num(m.chuva_p10), num(m.chuva_p90), `${num(m.temp_med, 1)} °C`]) },
    });
}

function educacao(alvo, r) {
    const ed = r.secoes.educacao;
    const ideb = ed.ideb.filter((x) => x.anos_iniciais_publica != null || x.anos_finais_publica != null);
    const pi = ed.previsao_ideb.anos_iniciais?.valores[0], pf = ed.previsao_ideb.anos_finais?.valores[0];
    const alvoAno = Number(pi?.alvo ?? pf?.alvo);
    const anos = [...ideb.map((x) => x.ano), ...(alvoAno ? [alvoAno] : [])];
    const n = ideb.length;
    // Projeção: segmento tracejado do último IDEB até o valor previsto.
    const proj = (campo, p) => anos.map((_, i) => (i === n - 1 ? ideb[n - 1][campo] : i === n && p ? p.valor : null));
    linhas(alvo, {
        titulo: 'IDEB da rede pública',
        subtitulo: `Escala de 0 a 10. Tracejado: projeção para ${alvoAno || '—'}.`,
        legenda: [{ nome: 'Anos iniciais (1º ao 5º)', cor: COR.s1, tipo: 'linha' }, { nome: 'Anos finais (6º ao 9º)', cor: COR.s2, tipo: 'linha' }, { nome: 'Projeção', cor: COR.neutra, tipo: 'tracejada' }],
        x: anos, formatoX: String,
        series: [
            { nome: 'Anos iniciais', cor: COR.s1, semRotulo: !!pi, valores: [...ideb.map((x) => x.anos_iniciais_publica), null] },
            { nome: 'Anos finais', cor: COR.s2, semRotulo: !!pf, valores: [...ideb.map((x) => x.anos_finais_publica), null] },
            ...(pi ? [{ nome: 'Projeção anos iniciais', cor: COR.s1, tracejado: true, valores: proj('anos_iniciais_publica', pi) }] : []),
            ...(pf ? [{ nome: 'Projeção anos finais', cor: COR.s2, tracejado: true, valores: proj('anos_finais_publica', pf) }] : []),
        ],
        formato: (v) => num(v, 1), fonte: FONTE.inep,
        tabela: { colunas: ['Ano', 'Anos iniciais', 'Anos finais', 'Ensino médio (estadual)'], linhas: [...linhasTabela(ideb, (x) => [x.ano, num(x.anos_iniciais_publica, 1), num(x.anos_finais_publica, 1), num(x.ensino_medio_estadual, 1)]), ...(alvoAno ? [[`${alvoAno} (projeção)`, pi ? `${num(pi.valor, 1)} (${num(pi.li80, 1)} a ${num(pi.ls80, 1)})` : '—', pf ? `${num(pf.valor, 1)} (${num(pf.li80, 1)} a ${num(pf.ls80, 1)})` : '—', '']] : [])] },
    });
    const ult = ideb.at(-1);
    barras(alvo, {
        titulo: `Rede municipal e estadual, IDEB ${ult.ano}`,
        itens: [
            { rotulo: 'Anos iniciais, municipal', valor: ult.anos_iniciais_municipal, cor: COR.s1 },
            { rotulo: 'Anos iniciais, estadual', valor: ult.anos_iniciais_estadual, cor: COR.s1 },
            { rotulo: 'Anos finais, municipal', valor: ult.anos_finais_municipal, cor: COR.s2 },
            { rotulo: 'Anos finais, estadual', valor: ult.anos_finais_estadual, cor: COR.s2 },
            { rotulo: 'Ensino médio, estadual', valor: ult.ensino_medio_estadual, cor: COR.s3 },
        ].filter((x) => x.valor != null),
        nome: 'IDEB', formato: (v) => num(v, 1), fonte: FONTE.inep,
    });
}

export const desenhar = { populacao, economia, financas, compras, saude, clima, educacao };

export const ORDEM = [
    ['populacao', 'População'], ['economia', 'Economia'], ['financas', 'Finanças'], ['compras', 'Compras'],
    ['saude', 'Saúde'], ['clima', 'Clima'], ['educacao', 'Educação'],
];

// Eixos com unidades: reexportados para quem monta gráficos fora daqui.
export { eixo, eixoReais, eixoPct };
