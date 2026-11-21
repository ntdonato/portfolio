// Monta as listas de projetos do portfólio.
// - DESTAQUES: escolhidos à mão (edite esta lista para incluir novos projetos).
// - Repositórios: vêm da API pública do GitHub. Todo repositório PÚBLICO aparece sozinho.

const USUARIO_GITHUB = 'ntdonato';

const DESTAQUES = [
    {
        nome: 'Formulário de inscrição',
        descricao: 'Sistema de inscrições da Semana Acadêmica: Node.js, Express e SQLite, com área '
                 + 'administrativa protegida, LGPD, backups e publicação em VPS com Nginx, PM2 e HTTPS.',
        tecnologias: ['Node.js', 'Express', 'SQLite', 'Nginx', 'VPS'],
        site: 'https://formulario.natandonato.io',
        repositorio: 'formulario_db_vps',
    },
];

// Repositórios que não devem aparecer na lista automática (ex.: os que já estão nos destaques)
const OCULTAR = new Set(DESTAQUES.map((d) => d.repositorio).filter(Boolean));

// Cria um elemento com texto, sem usar innerHTML (o texto vem de fora e não deve virar HTML)
function criar(tag, texto, classe) {
    const el = document.createElement(tag);
    if (texto) el.textContent = texto;
    if (classe) el.className = classe;
    return el;
}

function link(texto, url) {
    const a = criar('a', texto);
    a.href = url;
    a.rel = 'noopener';
    return a;
}

function cartao({ nome, descricao, tecnologias = [], meta, site, repositorioUrl }) {
    const art = criar('article', null, 'projeto');
    art.append(criar('h3', nome));
    art.append(criar('p', descricao || 'Sem descrição.'));

    if (tecnologias.length) {
        const ul = criar('ul', null, 'etiquetas');
        for (const t of tecnologias) ul.append(criar('li', t));
        art.append(ul);
    }
    if (meta) art.append(criar('span', meta, 'meta'));

    const acoes = criar('div', null, 'acoes');
    if (site) acoes.append(link('Ver online →', site));
    if (repositorioUrl) acoes.append(link('Código', repositorioUrl));
    art.append(acoes);
    return art;
}

function mostrarDestaques() {
    const alvo = document.getElementById('lista-destaques');
    for (const d of DESTAQUES) {
        alvo.append(cartao({
            ...d,
            repositorioUrl: d.repositorio ? `https://github.com/${USUARIO_GITHUB}/${d.repositorio}` : null,
        }));
    }
}

async function mostrarRepositorios() {
    const alvo = document.getElementById('lista-repositorios');
    try {
        const resp = await fetch(
            `https://api.github.com/users/${USUARIO_GITHUB}/repos?per_page=100&sort=pushed`,
            { headers: { Accept: 'application/vnd.github+json' } },
        );
        if (!resp.ok) throw new Error(`GitHub respondeu ${resp.status}`);
        const repos = (await resp.json()).filter((r) => !r.fork && !r.archived && !OCULTAR.has(r.name));

        alvo.replaceChildren();
        if (!repos.length) {
            alvo.append(criar('p', 'Nenhum repositório público por enquanto.', 'suave'));
            return;
        }
        const data = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' });
        for (const r of repos) {
            alvo.append(cartao({
                nome: r.name,
                descricao: r.description,
                tecnologias: [r.language, ...(r.topics || [])].filter(Boolean),
                meta: `Atualizado em ${data.format(new Date(r.pushed_at))}`,
                site: r.homepage || null,
                repositorioUrl: r.html_url,
            }));
        }
    } catch (erro) {
        console.error(erro);
        alvo.replaceChildren();
        const p = criar('p', 'Não foi possível carregar os repositórios agora. Veja direto no ', 'suave');
        p.append(link('GitHub', `https://github.com/${USUARIO_GITHUB}`), '.');
        alvo.append(p);
    }
}

document.getElementById('ano').textContent = new Date().getFullYear();
mostrarDestaques();
mostrarRepositorios();
