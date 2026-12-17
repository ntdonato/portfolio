// Carregamento do relatório e formatação de números em pt-BR (painel e revista).

export async function carregarRelatorio() {
    const url = new URL('../dados/relatorio.json', import.meta.url);
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`não foi possível carregar os dados (HTTP ${r.status})`);
    return r.json();
}

const nf = (casas) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: 0 });
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

export const num = (v, casas = 0) => (v == null || !Number.isFinite(v) ? '—' : nf(casas).format(v));
export const pct = (v, casas = 1) => (v == null ? '—' : `${nf(casas).format(v)}%`);
export const sinal = (v, casas = 1) => (v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(casas).format(Math.abs(v))}`);

// R$ em escala legível: R$ 302,2 mi · R$ 38,5 mil · R$ 1,2 bi · R$ 850.
export function reais(v, casas = 1) {
    if (v == null || !Number.isFinite(v)) return '—';
    const a = Math.abs(v), menos = v < 0 ? '−' : '';
    if (a >= 1e9) return `${menos}R$ ${nf(casas).format(a / 1e9)} bi`;
    if (a >= 1e6) return `${menos}R$ ${nf(casas).format(a / 1e6)} mi`;
    if (a >= 1e4) return `${menos}R$ ${nf(casas).format(a / 1e3)} mil`;
    return `${menos}R$ ${nf(0).format(a)}`;
}

// Marcas de eixo: compactas (10 mil, 2 mi).
export const eixo = (v) => compacto.format(v);
export const eixoReais = (v) => (v === 0 ? '0' : `R$ ${compacto.format(v)}`);
export const eixoPct = (v) => `${nf(0).format(v)}%`;

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const mesCurto = (p) => `${MESES[Number(p.slice(5, 7)) - 1]}/${p.slice(2, 4)}`;            // '2026-11' → 'nov/26'
export const mesLongo = (p) => `${MESES_LONGOS[Number(p.slice(5, 7)) - 1]} de ${p.slice(0, 4)}`;   // → 'novembro de 2026'
export const semana = (s) => `sem. ${String(s).slice(4)}/${String(s).slice(0, 4)}`;              // 202647 → 'sem. 47/2026'
export const semanaCurta = (s) => `${String(s).slice(4)}/${String(s).slice(2, 4)}`;              // → '47/26'

export function data(iso, longa = false) {
    const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
    return d.toLocaleDateString('pt-BR', longa ? { day: 'numeric', month: 'long', year: 'numeric' } : undefined);
}

export const edicao = (iso) => {
    const d = new Date(iso);
    return `${MESES_LONGOS[d.getMonth()].replace(/^./, (c) => c.toUpperCase())} de ${d.getFullYear()}`;
};

// Cores por papel (definidas no CSS; mudam no modo escuro).
export const COR = {
    s1: 'var(--s1)', s2: 'var(--s2)', s3: 'var(--s3)', s4: 'var(--s4)',
    neutra: 'var(--neutra)', faixa: 'var(--faixa)',
    bom: 'var(--bom)', atencao: 'var(--atencao)', serio: 'var(--serio)', critico: 'var(--critico)',
    acima: 'var(--div-acima)', abaixo: 'var(--div-abaixo)',
};

export const NIVEL = {
    verde: { cor: COR.bom, icone: '●', nome: 'Normal' },
    amarelo: { cor: COR.atencao, icone: '▲', nome: 'Atenção' },
    vermelho: { cor: COR.critico, icone: '■', nome: 'Alerta' },
};
