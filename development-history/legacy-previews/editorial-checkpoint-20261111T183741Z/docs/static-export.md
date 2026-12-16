# Demonstração estática no Cloudflare Pages

## Escopo

A aplicação usa Next.js App Router com `output: 'export'`. `npm run build` executa Server Components no build e gera HTML, CSS, JavaScript e payloads de navegação em `out/`. Não existe servidor Next em execução no destino. O comando usa o compilador Webpack do próprio Next (`next build --webpack`), pois o Turbopack encontrou restrição de portas internas neste ambiente; isso não altera o formato estático nem requer novas dependências. Não foram feitos deploy, push, conexão Supabase ou coleta de dados pessoais nesta etapa.

| Rota | Compatibilidade |
| --- | --- |
| `/` | Conteúdo e tema Lourenço gerados no build; navegação de catálogo preservada. |
| `/agendar/` | Formulário pré-renderizado; apenas a ponte de `?servico=` suspende no cliente. Serviço válido é pré-selecionado após hidratação; desconhecido usa o padrão. Horários e resultado continuam fictícios. |
| `/admin/` | Painel público estático com fixtures; filtro por dia no navegador. Não é uma área autenticada. |

`trailingSlash: true` produz `agendar/index.html` e `admin/index.html`, permitindo acesso direto/recarga sem fallback de SPA. O Cloudflare Pages normaliza URLs sem barra final. `404.html` mantém uma resposta de página inexistente em vez de redirecionar tudo à landing.

## Configuração futura no Pages — não executada

- Repositório: `alissonrochas/barbershop` (privado; acesso ao GitHub exige autorização separada).
- Preset: Next.js (Static HTML Export).
- Diretório raiz: raiz do repositório.
- Comando de build: `npm run build` (dependências instaladas via npm/lockfile).
- Diretório de publicação: `out`.
- Node: usar a versão 24 validada localmente; configurar `NODE_VERSION=24` no ambiente de build.
- Nenhuma chave Supabase, segredo, token de aplicação ou serviço pago é necessário.
- Publicar somente `out/`, nunca a raiz, `.git`, `.env` ou documentação interna. A pasta gerada está ignorada pelo Git.
- Não são necessários adaptador Next para SSR, Functions, Worker, Wrangler ou domínio pago. O destino é a hospedagem estática Pages, sujeito aos limites do plano gratuito vigentes.
- A eventual conexão Git pode disparar builds/deploys automaticamente. Não conectar nem enviar esta alteração sem aprovação.

`public/_headers` é copiado para `out/_headers` e define os quatro cabeçalhos de segurança que antes dependiam do servidor Next. Não usamos `headers()` no next.config porque ele não é aplicado no export. `next/image` permanece, com `unoptimized: true`: os arquivos locais são servidos diretamente, sem `/_next/image` ou serviço externo.

## Validação local do artefato

```bash
npm ci
npm run build
npm run lint
npm run typecheck
npm test
npm start
```

`npm start` serve somente `out/` em http://127.0.0.1:3001, usando Node sem novas dependências. É um preview local, não um backend ou servidor de produção; o script não emula regras `_headers` do Pages. Permite GET/HEAD, acesso direto, redirects para diretórios com barra e página 404.

Após o build, execute `npm run test:e2e` com Chromium instalado. A suíte inicia o preview automaticamente; encerre um preview manual antes para liberar 3001. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome` permite usar Chrome local. Por padrão os testes não reutilizam um servidor Next dev, garantindo que o teste atinja o export. `npm run dev` continua disponível em 3000 para desenvolvimento.

## Limitações e retorno ao servidor

- Conteúdo, tema e tenants exportados são públicos e congelados no build. Mudanças exigem rebuild. Não incluir dados pessoais, segredos ou cadastros reais em fixtures/configurações públicas.
- A arquitetura de configuração, domínio, repositório de dados e migrations não foi removida. O único tenant disponível é Lourenço. Resolução de tenant por hostname em cada requisição não existe nesta hospedagem; múltiplos tenants futuros exigirão builds separados ou rotas pré-geradas por `generateStaticParams`, sem duplicar páginas.
- Sem SSR por requisição, cookies de sessão server-side, Server Actions, API de reservas, autorização no servidor, ISR ou otimização dinâmica de imagem. O estado demonstrativo é apenas de memória e se perde ao recarregar.
- A interação do formulário depende de JavaScript; os controles iniciais são pré-renderizados. Sem ele, uma orientação explícita informa a dependência e nenhuma simulação é enviada. Não coletamos dados de cliente para contornar essa limitação.
- Para voltar a recursos de servidor: remover `output: 'export'` e escolher runtime compatível com Next.js; trocar `start` por `next start` se o runtime for Node; atualizar preview/testes e restaurar headers no servidor (ou mantê-los no host). Reavaliar `images.unoptimized` conforme o suporte do host. Não basta enviar `out/` ao Pages para habilitar backend.
- A leitura cliente da query pode permanecer; se a renderização por requisição for desejável, voltar a passar `searchParams` da página para BookingDemo. A separação de domínio/tema/fixtures permanece independente dessa escolha.
- Integração real futura exige adaptador server-only Supabase, Auth, RLS, resolução de tenant validada e função transacional com validação de expediente e constraint anti-sobreposição. Nada disso foi substituído por segurança no navegador.

## Referências oficiais consultadas

- Next.js instalado: `node_modules/next/dist/docs/01-app/02-guides/static-exports.md` e referência `use-search-params.md`.
- [Cloudflare Pages: Next.js estático](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/).
- [Cloudflare Pages: configuração de build](https://developers.cloudflare.com/pages/configuration/build-configuration/).
- [Cloudflare Pages: cabeçalhos](https://developers.cloudflare.com/pages/configuration/headers/).
