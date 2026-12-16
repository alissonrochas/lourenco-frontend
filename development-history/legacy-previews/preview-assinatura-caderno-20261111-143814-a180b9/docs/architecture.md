# Arquitetura e decisões

## ADR 001 — App Router e limites
Status: adotado. Landing, shell e páginas usam renderização no servidor. Somente agenda e painel demonstrativo hidratam interações. O componente Button segue a composição shadcn/ui com Slot, CVA e tokens locais; components.json permite evolução sem instalar skills.

src/app contém rotas; src/components contém apresentação; src/config contém identidade e resolução de tenant; src/domain contém regras puras; src/data/demo contém somente fixtures e consultas fictícias. O MVP não inicia conexão Supabase nem exige credenciais. A dependência oficial fica preparada para um adaptador server-only futuro.

## ADR 002 — White-label por configuração
Status: adotado. Uma implementação de páginas atende configurações de tenants. TenantConfig define identidade, timezone, cores, famílias tipográficas, unidade de espaçamento, raio, imagem e composição editorial/compacta. CSS variables e data-composition controlam apresentação. O único tenant registrado é Lourenço. Antes de liberar múltiplos tenants, hostname/slug validado deve selecionar a configuração e o escopo do repositório. A demo tem um conjunto de fixtures Lourenço; não é um backend multi-tenant operacional.

## ADR 003 — Demonstração explícita
Status: adotado. /admin é público e contém apenas dados fictícios. Não há login simulado. /agendar calcula horários em memória e termina em uma mensagem de simulação, sem criar reserva, enviar dados ou persistir estado. Um profissional é selecionado automaticamente; a arquitetura mantém lista de profissionais e vínculos com serviços. A interface de escolha aparece apenas quando existir mais de um profissional.

## ADR 004 — Supabase e isolamento
Status: planejado, migration inicial criada e NÃO executada. PostgreSQL mantém tenant_id nas entidades; chaves estrangeiras compostas impedem cruzamento entre estabelecimentos. Associação de membros liga auth.users ao tenant; RLS permite apenas membros autorizados. Acesso anônimo de produção permanece negado. Cadastro de membros exige operação administrativa privilegiada, nunca cliente público. Futuro catálogo público deve usar view/RPC com campos mínimos; futuras reservas exigem endpoint autorizado e transacional. Supabase Auth é a opção de autenticação futura, não foi conectado.

## ADR 005 — Integridade de agenda
Status: base SQL proposta. Reservas e bloqueios compartilham calendar_entries. Constraint GiST exclui intervalos ativos sobrepostos por tenant/profissional, inclusive em concorrência. booking_details mantém dados da reserva sem expor informações de cliente ao público. Expediente e exceções precisam de validação adicional na função transacional futura; o schema sozinho não implementa o fluxo completo de produção.

## Incrementos
1. Entregue: estrutura, identidade, landing, agenda e painel demo, documentação e testes locais.
2. Validar migration em Supabase local, adicionar testes SQL/RLS/concorrência, implementar Auth e permissões administrativas.
3. Criar RPC transacional de reserva, API e repositório real separados da demo; validar calendário e regras de expediente no banco.
4. Resolver tenant por domínio validado, ampliar temas e testar isolamento entre dois tenants.
5. Publicação somente após autorização, auditoria e definição de dados reais de marca.

## ADR 006 — Acessibilidade e desempenho
Status: adotado. Navegação com landmarks e link para pular ao conteúdo; formulários com fieldset/legend e controles nativos de rádio/select; estados assíncronos anunciados; foco visível e redução de movimento. Tipografia usa famílias locais de sistema, sem requisições de fonte. A imagem principal tem dimensões reservadas via contêiner, next/image e prioridade de carregamento. Os testes de viewport verificam que o CTA inicial fica visível no mobile e que as telas não geram rolagem horizontal. Não há analytics ou scripts de terceiros. Core Web Vitals em produção exigem medição posterior; não foram presumidos a partir do build.

## ADR 007 — Export estático demonstrativo
Status: adotado para a demonstração. `output: 'export'` e `trailingSlash` geram arquivos em out/. A página de agendamento lê a query no cliente sob Suspense; os Server Components restantes executam no build. Cabeçalhos ficam em public/_headers para Pages e imagens usam arquivos locais sem otimizador. O preview serve arquivos com Node, sem backend. Configurações multi-tenant, regras e migrations foram preservadas. Não é a arquitetura de execução do SaaS autenticado: a transição de volta ao servidor está descrita em docs/static-export.md.

## ADR 008 — Protótipo híbrido e hidratação estável
Status: adotado localmente. Identidade editorial signature e operações notebook usam tokens semânticos e configuração de marca separada. O formulário é pré-renderizado, com uma pequena ponte de query sob Suspense; não há substituição do formulário inteiro na hidratação. Fixtures síncronas preservam a separação do repositório e evitam rede/carregamento artificiais. O adaptador assíncrono permanece para compatibilidade. Foco e anúncios de estado pertencem aos componentes interativos. Nenhuma mudança nas regras de isolamento ou persistência. Ver docs/prototype-direction.md.
