// Textos gerados a partir dos dados: manchete, linha fina, parágrafos e um número em destaque por seção.
// Tudo sai do relatório; nenhuma frase afirma algo que os números não mostrem.
import { num, pct, reais, sinal, mesLongo, semana } from './formato.js';

const ultimo = (xs, campo) => xs.filter((x) => x[campo] != null).at(-1);
const variacaoPct = (a, b) => (a == null || !b ? null : 100 * (a / b - 1));

export function textoPopulacao(p) {
    const atual = p.serie_populacao.at(-1);
    const c = p.censos;
    const env = p.envelhecimento;
    const envelheceu = env[2010] && env[2022] ? env[2022] / env[2010] : null;
    const devagar = c.crescimento_anual_pct != null && c.crescimento_anual_pct < 0.5;
    return {
        chamada: 'População e território',
        titulo: devagar && envelheceu > 1.5 ? 'Uma cidade que cresce devagar e envelhece depressa'
            : devagar ? 'Uma população quase estável' : 'Uma cidade em crescimento',
        linhaFina: `${num(atual.valor)} moradores pela estimativa de ${atual.ano} do IBGE; o Censo 2022 contou ${num(c[2022])}.`,
        paragrafos: [
            `Entre os Censos de 2010 e 2022, Parobé passou de ${num(c[2010])} para ${num(c[2022])} habitantes, `
            + `um ritmo de ${pct(c.crescimento_anual_pct, 2)} ao ano. As estimativas feitas na década anterior, `
            + 'que partiam do Censo 2010, imaginavam uma cidade bem maior, e foram corrigidas pela contagem.',
            envelheceu ? `O índice de envelhecimento, que compara idosos (65 anos ou mais) com crianças de até 14 anos, foi de ${num(env[2010])} `
                + `em 2010 para ${num(env[2022])} em 2022: ${envelheceu >= 2 ? 'mais que dobrou' : `subiu ${pct(100 * (envelheceu - 1), 0)}`}. `
                + 'Isso muda a demanda por serviços: menos vagas de creche ao longo do tempo, mais atenção à saúde dos idosos.' : null,
            p.ambiente.arborizacao_pct ? `No Censo 2022, ${pct(p.ambiente.arborizacao_pct, 0)} dos moradores viviam em ruas arborizadas `
                + `e ${pct(p.ambiente.esgoto_adequado_pct, 0)} tinham esgotamento sanitário adequado.` : null,
        ].filter(Boolean),
        destaque: envelheceu ? { numero: num(env[2022]), texto: 'idosos para cada 100 crianças em 2022' } : null,
    };
}

export function textoEconomia(e) {
    const pc = e.pib_per_capita_ibge.at(-1), pcAnt = e.pib_per_capita_ibge.at(-2);
    const va = e.valor_adicionado.at(-1);
    const emp = ultimo(e.emprego_formal, 'pessoal_ocupado');
    const cresc = e.pib_crescimento_real_medio_pct_ano;
    const prev = e.previsao_pib_per_capita?.valores.at(-1);
    const varReal = variacaoPct(pc.valor_real, pcAnt?.valor_real);
    return {
        chamada: 'Economia e trabalho',
        titulo: va.industria_pct >= 25 ? 'A indústria ainda dá o tom' : 'Uma economia de serviços',
        linhaFina: `PIB por habitante de ${reais(pc.valor_real)} em ${pc.ano}, em valores de hoje, `
            + `${varReal == null ? '' : `${varReal >= 0 ? 'alta' : 'queda'} real de ${pct(Math.abs(varReal))} sobre o ano anterior`}.`,
        paragrafos: [
            `Em ${va.ano}, a indústria respondeu por ${pct(va.industria_pct, 0)} do valor adicionado da economia de Parobé, `
            + `os serviços por ${pct((100 * va.servicos) / va.total, 0)} e a administração pública por ${pct((100 * va.administracao_publica) / va.total, 0)}. `
            + 'O calçado, base histórica da cidade, está dentro da fatia industrial.',
            cresc?.valor != null ? `Descontada a inflação, o PIB cresceu em média ${pct(cresc.valor, 1)} ao ano entre ${cresc.de} e ${cresc.ate}, `
                + `${cresc.valor < 1 ? 'um ritmo lento, com anos de queda no meio do caminho' : 'com altos e baixos ao longo do período'}.` : null,
            emp ? `O cadastro de empresas do IBGE registrava ${num(emp.pessoal_ocupado)} pessoas ocupadas em ${emp.ano}, `
                + `${num(emp.assalariados)} delas assalariadas, com salário médio de ${num(emp.salario_medio_sm, 1)} salários mínimos.` : null,
            prev ? `A projeção estatística para o PIB per capita de ${prev.alvo}, em valores nominais, é de ${reais(prev.valor)}, `
                + `com 80% de chance de ficar entre ${reais(prev.li80)} e ${reais(prev.ls80)}. O IBGE divulga o PIB municipal com cerca de dois anos de atraso.` : null,
        ].filter(Boolean),
        destaque: { numero: pct(va.industria_pct, 0), texto: `da economia vinha da indústria em ${va.ano}` },
    };
}

export function textoFinancas(f) {
    const a = f.anual.at(-1), a0 = f.anual[0];
    const ac = f.ano_corrente;
    const rv = ac?.previsao_receita?.valores[0], dv = ac?.previsao_despesa?.valores[0];
    const saldo = ac?.resultado_projetado;
    const fn = f.despesa_por_funcao.funcoes;
    const crescReal = variacaoPct(a.receita_real, a0.receita_real);
    return {
        chamada: 'Finanças da Prefeitura',
        titulo: saldo == null ? 'As contas da Prefeitura'
            : saldo > 0 ? `${ac.ano} caminha para fechar no azul` : `${ac.ano} caminha para fechar no vermelho`,
        linhaFina: rv && dv ? `Projeção pelo ${ac.bimestre}º bimestre: receita de ${reais(rv.valor)} e despesa empenhada de ${reais(dv.valor)}.`
            : `Receita de ${reais(a.receita)} em ${a.ano}.`,
        paragrafos: [
            rv && dv ? `Até o ${ac.bimestre}º bimestre de ${ac.ano}, a Prefeitura arrecadou ${reais(ac.receita_ate_agora)} e empenhou `
                + `${reais(ac.despesa_empenhada_ate_agora)}. Pelo ritmo dos anos anteriores, o ano deve fechar com receita entre `
                + `${reais(rv.li80)} e ${reais(rv.ls80)} e despesa entre ${reais(dv.li80)} e ${reais(dv.ls80)} `
                + `(faixas de 80%). A diferença projetada é de ${reais(saldo)}.` : null,
            `Corrigida pela inflação, a receita anual passou de ${reais(a0.receita_real)} em ${a0.ano} para ${reais(a.receita_real)} em ${a.ano}, `
            + `${crescReal >= 0 ? 'alta' : 'queda'} real de ${pct(Math.abs(crescReal), 0)}. Por morador, são ${reais(a.receita_por_hab_real)} por ano.`,
            `A arrecadação própria (impostos e taxas municipais) é ${pct(a.autonomia_pct, 0)} da receita corrente: `
            + 'a maior parte do dinheiro vem de transferências da União e do Estado. '
            + `Os investimentos ficaram em ${pct(a.investimento_pct, 1)} da despesa de ${a.ano}.`,
            fn.length ? `Na despesa por área de ${f.despesa_por_funcao.ano}, ${fn[0].funcao.toLowerCase()} levou ${pct(fn[0].pct, 0)} `
                + `e ${fn[1].funcao.toLowerCase()}, ${pct(fn[1].pct, 0)}.` : null,
        ].filter(Boolean),
        destaque: saldo != null ? { numero: reais(saldo, 0), texto: `de diferença projetada entre receita e despesa em ${ac.ano}` }
            : { numero: reais(a.receita_por_hab_real, 0), texto: 'de receita por morador' },
    };
}

export function textoCompras(c) {
    const atual = c.por_ano.at(-1);
    const hist = c.por_ano.filter((a) => a.ano < atual.ano);
    const media = hist.reduce((s, a) => s + a.sem_licitacao_pct, 0) / hist.length;
    const top = c.fornecedores.top10[0];
    const eco = c.economia_em_licitacoes.at(-1);
    const venc = c.vencendo_90_dias;
    return {
        chamada: 'Compras públicas',
        titulo: atual.sem_licitacao_pct > media * 1.5 ? 'Mais contratos sem licitação' : 'Quem vende para a Prefeitura',
        linhaFina: `${pct(atual.sem_licitacao_pct, 0)} do valor contratado em ${atual.ano} foi por dispensa ou inexigibilidade; a média desde ${c.por_ano[0].ano} é de ${pct(media, 0)}.`,
        paragrafos: [
            `A Prefeitura registrou ${num(atual.contratos)} contratos em ${atual.ano}, somando ${reais(atual.valor)}. `
            + (atual.maior_contratacao_direta ? `A maior contratação direta foi com ${atual.maior_contratacao_direta.fornecedor}, `
                + `${pct(atual.maior_contratacao_direta.pct_do_sem_licitacao, 0)} do valor sem licitação. ` : '')
            + 'Contratação direta é legal em vários casos (emergências, fornecedor único, entidades de saúde); o indicador mostra onde vale olhar com atenção.',
            `De ${c.fornecedores.periodo}, o maior fornecedor foi ${top.nome}, com ${pct(top.pct, 1)} do valor. `
            + `Os cinco maiores somam ${pct(c.fornecedores.top5_pct, 0)}. Empresas de Parobé ficaram com ${pct(c.fornecedores.de_parobe_pct, 0)} `
            + `do valor e empresas gaúchas com ${pct(c.fornecedores.do_rs_pct, 0)}.`,
            eco ? `Nas ${num(eco.licitacoes)} licitações de ${eco.ano} com valor estimado e homologado, o preço final ficou ${pct(eco.economia_pct, 0)} abaixo do estimado.` : null,
            venc.length ? `${num(venc.length)} contratos da Prefeitura e da Câmara vencem nos próximos 90 dias, somando ${reais(venc.reduce((s, v) => s + (v.valor ?? 0), 0))}.` : null,
        ].filter(Boolean),
        destaque: { numero: pct(atual.sem_licitacao_pct, 0), texto: `do valor contratado em ${atual.ano} foi sem licitação` },
    };
}

export function textoSaude(sd) {
    const d = sd.dengue;
    const pico = d.por_ano.reduce((a, b) => (b.casos > a.casos ? b : a));
    const anoAtual = d.por_ano.at(-1);
    const prev = d.previsao?.valores ?? [];
    const somaPrev = prev.reduce((s, v) => s + v.valor, 0);
    return {
        chamada: 'Saúde e dengue',
        titulo: d.nivel_alerta_atual >= 3 ? 'Dengue em alta: alerta ligado' : d.nivel_alerta_atual === 2 ? 'Dengue pede atenção' : 'Dengue sob controle, por enquanto',
        linhaFina: `${num(d.ultimas_4_semanas)} casos nas últimas quatro semanas; nível ${d.nivel_alerta_atual} do InfoDengue.`,
        paragrafos: [
            `A dengue chegou para ficar em Parobé em ${d.por_ano.find((a) => a.casos >= 100)?.ano ?? pico.ano}. O pior ano foi ${pico.ano}, com ${num(pico.casos)} casos `
            + `e ${pico.semanas_em_alerta} semanas em alerta. Em ${anoAtual.ano} foram ${num(anoAtual.casos)} casos até agora.`,
            prev.length ? `O modelo estatístico projeta ${num(somaPrev)} casos nas próximas quatro semanas (até a ${semana(prev.at(-1).alvo)}), `
                + `com no máximo ${num(Math.max(...prev.map((p) => p.ls80)))} por semana na faixa de 80%. É uma estimativa, não um alerta oficial: `
                + 'a referência é o InfoDengue e a Secretaria de Saúde.' : null,
            `A cidade tem ${num(sd.estabelecimentos.length)} estabelecimentos de saúde no cadastro nacional (CNES), `
            + `com ${num(sd.ubs_sus_por_10mil_hab, 1)} unidades básicas do SUS para cada 10 mil moradores.`,
        ].filter(Boolean),
        destaque: { numero: num(pico.casos), texto: `casos de dengue em ${pico.ano}, o pior ano da série` },
    };
}

export function textoClima(cl) {
    const um = cl.ultimo_mes_completo;
    const t = cl.tendencia;
    const prox = cl.climatologia_proximo_mes;
    const maior = cl.dias_mais_chuvosos[0];
    const chuvoso = um && um.anomalia_chuva_pct > 25, seco = um && um.anomalia_chuva_pct < -25;
    return {
        chamada: 'Clima e ambiente',
        titulo: chuvoso ? `${um.nome.replace(/ de \d+$/, '').replace(/^./, (c) => c.toUpperCase())} mais chuvoso que o normal`
            : seco ? `${um.nome.replace(/ de \d+$/, '').replace(/^./, (c) => c.toUpperCase())} mais seco que o normal` : 'Um clima que esquenta aos poucos',
        linhaFina: um ? `Choveu ${num(um.chuva_mm)} mm em ${um.nome}, contra ${num(um.chuva_normal_mm)} mm da média de ${cl.normal.periodo}.` : '',
        paragrafos: [
            um ? `${um.nome.replace(/^./, (c) => c.toUpperCase())} teve ${sinal(um.anomalia_chuva_pct, 0)}% de chuva em relação à média histórica do mês `
                + `e temperatura média de ${num(um.temp_med, 1)} °C, ${sinal(um.anomalia_temp_c, 1)} °C em relação ao normal.` : null,
            t.temperatura_c ? `Desde ${t.temperatura_c.de}, a temperatura média anual sobe cerca de ${num(t.temperatura_c.por_decada, 1)} °C por década, `
                + `e os dias com máxima de 35 °C ou mais aumentam em ${num(t.dias_acima_35c.por_decada, 1)} por década. `
                // Faixa de 80% que cruza o zero: não dá para dizer se a chuva aumenta ou diminui.
                + `A chuva anual ${t.chuva_mm.li80 < 0 && t.chuva_mm.ls80 > 0 ? 'não mostra tendência clara' : `${t.chuva_mm.por_decada > 0 ? 'aumenta' : 'diminui'} cerca de ${num(Math.abs(t.chuva_mm.por_decada))} mm por década`}.` : null,
            maior ? `O dia mais chuvoso desde ${cl.anual[0].ano} foi ${new Date(`${maior.data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}, com ${num(maior.chuva_mm)} mm.` : null,
            `Para ${prox.nome}, o normal é chover ${num(prox.chuva_mm)} mm (em 8 de cada 10 anos, entre ${num(prox.chuva_p10)} e ${num(prox.chuva_p90)} mm), `
            + `com mínimas de ${num(prox.temp_min)} °C e máximas de ${num(prox.temp_max)} °C. Não é previsão do tempo: é o que costuma acontecer.`,
        ].filter(Boolean),
        destaque: um ? { numero: `${sinal(um.anomalia_chuva_pct, 0)}%`, texto: `de chuva em ${um.nome}, frente ao normal` }
            : { numero: `+${num(t.temperatura_c.por_decada, 1)} °C`, texto: 'por década na temperatura média' },
    };
}

export function textoEducacao(ed) {
    const ult = ultimo(ed.ideb, 'anos_iniciais_publica');
    const ant = ed.ideb.filter((r) => r.anos_iniciais_publica != null).at(-2);
    const pi = ed.previsao_ideb.anos_iniciais?.valores[0], pf = ed.previsao_ideb.anos_finais?.valores[0];
    return {
        chamada: 'Educação',
        titulo: ult.anos_iniciais_publica > (ant?.anos_iniciais_publica ?? 99) ? 'O IDEB voltou a subir' : 'O desafio dos anos finais',
        linhaFina: `IDEB ${ult.ano} da rede pública: ${num(ult.anos_iniciais_publica, 1)} nos anos iniciais e ${num(ult.anos_finais_publica, 1)} nos anos finais.`,
        paragrafos: [
            `O IDEB combina aprovação e desempenho em provas, numa escala de 0 a 10. Nos anos iniciais (1º ao 5º ano), a rede pública de Parobé `
            + `foi de ${num(ed.ideb[0].anos_iniciais_publica, 1)} em ${ed.ideb[0].ano} para ${num(ult.anos_iniciais_publica, 1)} em ${ult.ano}; nos anos finais (6º ao 9º), `
            + `de ${num(ed.ideb[0].anos_finais_publica, 1)} para ${num(ult.anos_finais_publica, 1)}.`,
            ult.anos_iniciais_estadual != null ? `Em ${ult.ano}, a rede estadual teve ${num(ult.anos_iniciais_estadual, 1)} nos anos iniciais e a municipal, ${num(ult.anos_iniciais_municipal, 1)}.` : null,
            pi ? `Pela tendência, o IDEB ${pi.alvo} dos anos iniciais deve ficar perto de ${num(pi.valor, 1)} (entre ${num(pi.li80, 1)} e ${num(pi.ls80, 1)})`
                + (pf ? ` e o dos anos finais perto de ${num(pf.valor, 1)} (entre ${num(pf.li80, 1)} e ${num(pf.ls80, 1)}).` : '.')
                + ' Com uma edição a cada dois anos, a série é curta e a faixa é larga.' : null,
            `No Censo 2022, ${pct(ed.alfabetizacao_15_mais_pct_2022, 1)} das pessoas com 15 anos ou mais eram alfabetizadas, e `
            + `${pct(ed.escolarizacao_6_14_pct[2022], 1)} das crianças de 6 a 14 anos estavam na escola.`,
        ].filter(Boolean),
        destaque: { numero: num(ult.anos_iniciais_publica, 1), texto: `IDEB dos anos iniciais em ${ult.ano}` },
    };
}

// Linhas de chamada da capa da revista: uma por tema, curtas.
export function chamadasDeCapa(r) {
    const s = r.secoes;
    const ac = s.financas.ano_corrente;
    const um = s.clima.ultimo_mes_completo;
    const atual = s.compras.por_ano.at(-1);
    return [
        ac?.resultado_projetado != null ? { tema: 'Finanças', texto: `${ac.ano} deve fechar com ${reais(Math.abs(ac.resultado_projetado), 0)} ${ac.resultado_projetado >= 0 ? 'de folga' : 'de déficit'}` } : null,
        um ? { tema: 'Clima', texto: `${um.nome.replace(/^./, (c) => c.toUpperCase())}: ${sinal(um.anomalia_chuva_pct, 0)}% de chuva` } : null,
        { tema: 'Compras', texto: `${pct(atual.sem_licitacao_pct, 0)} do valor contratado sem licitação` },
        { tema: 'Dengue', texto: `${num(s.saude.dengue.ultimas_4_semanas)} casos em 4 semanas, nível ${s.saude.dengue.nivel_alerta_atual}` },
        { tema: 'Educação', texto: `IDEB ${num(s.educacao.ideb.at(-1).anos_iniciais_publica, 1)} nos anos iniciais` },
    ].filter(Boolean);
}

export const TEXTOS = {
    populacao: textoPopulacao, economia: textoEconomia, financas: textoFinancas, compras: textoCompras,
    saude: textoSaude, clima: textoClima, educacao: textoEducacao,
};

export { mesLongo };
