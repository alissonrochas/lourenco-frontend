# Lourenço Barbearia

MVP local, demonstrativo e preparado para evolução white-label. Não cria reservas, não autentica usuários e não conecta serviços externos. Conteúdo comercial, preços, profissionais e agenda são exemplos, não informações operacionais confirmadas.

## Iniciar

Requer Node.js 20.9+ (validado com Node 24) e npm.

```bash
npm ci
npm run dev
```

Acesse http://localhost:3000. Rotas: `/` landing, `/agendar` simulação, `/admin` painel público fictício. Nenhuma variável de ambiente é necessária. Datas fixas de 12 a 15/11/2026 tornam os exemplos reproduzíveis.

## Verificar

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright inicia o preview estático de `out/` em 3001 automaticamente (execute o build antes). Para testar o modo de desenvolvimento, use `PLAYWRIGHT_USE_DEV=1 npm run test:e2e`. Se houver Chrome instalado, pode usar `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome` em vez de baixar o Chromium. Para visualizar o export gerado, execute `npm start` e acesse http://127.0.0.1:3001. Esse preview usa somente arquivos estáticos, sem servidor Next. O typecheck inclui tipos de rotas gerados pelo Next; executar build também gera esses tipos.

## Estrutura

- `src/app`: rotas, layout, estados globais e estilos.
- `src/components`: interface; `ui/button.tsx` usa o padrão shadcn/ui.
- `src/config/tenants.ts`: registro e tokens white-label.
- `src/domain`: regras puras de disponibilidade.
- `src/data/demo`: fixtures isoladas, sem persistência.
- `public/images`: ilustração SVG local original, identificada como placeholder.
- `supabase/migrations`: schema inicial proposto, sem execução ou dados reais.
- `docs`: decisões, disponibilidade e relatório de validação.

Consulte [arquitetura](docs/architecture.md), [regras de disponibilidade](docs/availability.md) e [validação](docs/validation.md). Padrões de contribuição em [AGENTS.md](AGENTS.md).

## Limites

Supabase Auth, RPC de reserva, domínio por tenant, pagamentos e operação real ficam para próximos incrementos. RLS e constraint SQL precisam de validação em PostgreSQL/Supabase local antes de produção. O painel demo não deve receber dados reais. Não há endereço, depoimentos, métricas comerciais ou fotos reais inventadas. Nenhum deploy foi realizado.

## Repositório GitHub

Nome previsto: `barbershop`, com visibilidade privada. O envio depende de aprovação explícita. Consulte [a preparação e verificações](docs/github-preparation.md). Não versione credenciais; `.env.example` contém somente campos vazios e os arquivos de ambiente locais são ignorados.

## Export estático demonstrativo

`npm run build` gera `out/` para Cloudflare Pages. As rotas `/`, `/agendar/` e `/admin/` não exigem backend. Configuração futura: build `npm run build`, diretório `out`; nenhum deploy ou novo push foi realizado nesta etapa. Consulte [limitações, preview e retorno ao servidor](docs/static-export.md).

## Protótipo visual local

Direção híbrida Assinatura Lourenço + Caderno de horários: marfim dominante, agenda compacta e painel operacional. Consulte [decisões de design](docs/prototype-direction.md) e [validação](docs/validation.md). Nenhuma dependência ou fotografia real foi adicionada. `npm run build` e `npm start` permitem conferir as três telas em http://127.0.0.1:3001.
