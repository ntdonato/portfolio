# natandonato.io

Site pessoal: HTML e CSS puros, sem build, publicado numa VPS com Nginx.

```
index.html             início
blog/index.html        lista de textos (vazia por enquanto)
contato/index.html     formulário de contato (envia para /contato/enviar)
contato/obrigado.html  página de "mensagem enviada"
privacidade/index.html uso dos dados do formulário (LGPD)
estilo.css             estilo do site
parobe/                painel Raio-X de Parobé e a revista em PDF (CSS próprio em parobe/base.css)
deploy/nginx.conf      configuração do Nginx
```

## Publicação

Cada push na `main` roda `.github/workflows/deploy.yml`, que copia os arquivos para `/var/www/portfolio`
com `rsync --delete`: o que não estiver no repositório é apagado da VPS. A exceção é `parobe/dados/`,
onde a coleta semanal do raio-x-parobe grava o `relatorio.json` que o painel lê.

## Cache do CSS

O Nginx manda o navegador guardar CSS e JS por 1 hora. Ao mudar um CSS, aumente o número em
`?v=` no link de todas as páginas (`/estilo.css?v=2` → `?v=3`), senão os visitantes continuam vendo
a versão antiga por até uma hora.
