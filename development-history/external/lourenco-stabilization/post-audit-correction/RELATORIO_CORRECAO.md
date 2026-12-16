# Correção pós-auditoria — B1 e N1

Data: 07/12/2026. **B1 eliminado na matriz verificada e N1 corrigido. Os dois conjuntos estão prontos para publicação nas PRs existentes, mediante autorização do proprietário.** Isso não autoriza merge ou deploy; a revisão técnica final continua necessária.

## Estado e preservação

- Backend: worktree `/home/sid/.local/share/lourenco-stabilization/backend`, branch `fix/pr22-stabilization`, HEAD `70bdfe5cd23a3fe816bdb0516f4017787bd85ea2`.
- Frontend: worktree `/home/sid/.local/share/lourenco-stabilization/frontend`, branch `fix/pr14-stabilization`, HEAD `aceb54c8d37c4b14f5ef7587a460db1264aa8cdc`.
- Ambos estavam limpos e nos HEADs esperados antes de editar. Agora existem somente as 13 alterações descritas abaixo, não commitadas e sem staging.
- HEADs e mains locais permanecem inalterados. Arquivos de ambiente, lockfiles e bancos das pastas habituais/demonstração conferiram por SHA-256 com o snapshot da auditoria, antes e depois das verificações. Nenhuma migration foi executada neles; processos da demonstração não foram manipulados.
- Sem commit, push, merge, deploy ou atualização de descrição/comentário nas PRs. Correções anteriores das Etapas 1 e 1.1 preservadas.

## B1 — reflow administrativo

A navegação mantém as cinco ações e usa mais linhas quando necessário. Os rótulos permanecem inteiros, sem reduzir a fonte; a altura mínima normal é preservada e a caixa cresce com o conteúdo. ResizeObserver mede a barra fixa para reservar sua altura real no conteúdo, inclusive após mudança de fonte/viewport. O observer e os ajustes locais são removidos ao desmontar o painel.

Marca, monograma, perfil e notificações deixam de competir pelo mesmo espaço. O texto da marca pode ocupar a linha seguinte; o fundo azul e a curva dourada originais acompanham a altura do cabeçalho. Em desktop com texto ampliado, se a navegação superior não couber ao lado da marca, ela recebe uma linha abaixo, com espaço reservado. O layout normal conserva a navegação superior.

Serviços redistribuem nome, preço e ações; clientes mantêm nome e telefone longos com ações acessíveis; configurações redistribuem ícone/texto/seta; datas podem quebrar linha sem exceder a largura. O resumo diário preserva suas proporções normais e permite quebra quando o texto ampliado exige.

Não houve uso de overflow-x:hidden global, corte de texto relevante, remoção de ações, redução de fonte, mudança de paleta/tipografia/animações, nova dependência ou implementação de funcionalidades. A interface continua com a identidade e os componentes existentes.

A regressão R1 autentica contra backend real descartável, cadastra nome de serviço e cliente longos/telefone de 15 dígitos e examina as cinco seções em cinco larguras e duas fontes. Verifica largura do documento, legibilidade dos campos, rótulos dentro das caixas, separação entre marca e controles (inclusive navegação superior), reserva da barra, Tab/Enter e outline visível. São 50 combinações distintas, repetidas nos projetos desktop e mobile.

| Matriz | Antes | Depois |
| --- | --- | --- |
| Início, Agenda, Serviços, Clientes e Config. em 320/360/390/768/1440, fonte 100%/200% | 12/50 combinações com overflow de documento, além de sobreposições | 50/50 aprovadas no desktop e 50/50 no projeto mobile |
| Cabeçalho de desktop a 200% | A verificação ampliada também constatou navegação sobre a marca | Linha reservada quando necessária; sem colisão na matriz final |

As medições finais usam conteúdo mais longo que as capturas anteriores. [JSON desktop](matrix-desktop-final.json), [JSON mobile](matrix-mobile-final.json).

### Evidências antes/depois — 320 px, fonte 200%

| Seção | Antes | Depois |
| --- | --- | --- |
| Serviços | [captura](evidence-before/services-320-before.png) | [captura](evidence-after/services-320-after.png) |
| Agenda | [captura](evidence-before/agenda-320-before.png) | [captura](evidence-after/agenda-320-after.png) |
| Clientes | [captura](evidence-before/customers-320-before.png) | [captura](evidence-after/customers-320-after.png) |
| Configurações | [captura](evidence-before/settings-320-before.png) | [captura](evidence-after/settings-320-after.png) |

As capturas são full-page: a barra fixa aparece na posição da viewport da captura. O conteúdo continua rolável e reserva espaço ao final; a barra não foi removida para obter a imagem.

## N1 — preço agregado

O helper compartilhado totalPriceCents verifica cada preço e testa `priceCents > MAX_SAFE_INTEGER - total` ANTES de somar. Assim nunca produz uma soma insegura para depois tentar corrigi-la. O limite coincide com o CHECK do snapshot de preço existente no SQLite; não foi necessário alterar schema.

No caminho público a ordem continua: adquirir writer lock, validar data, ler serviços ativos, verificar reviewedServices, validar soma, resolver cliente e gravar. A soma excessiva é recusada antes de criar cliente. No caminho administrativo, o mesmo helper valida o total antes da disponibilidade/gravação; o cliente existente não é alterado. Snapshots continuam vindo dos models do servidor, nunca do preço enviado pelo navegador.

Ambos retornam HTTP 422, JSON/no-store, sem dados pessoais:

```json
{"code":"BOOKING_TOTAL_PRICE_INVALID","message":"O valor total dos serviços excede o limite permitido. Revise a seleção."}
```

Testes novos cobrem zero, total exatamente MAX_SAFE_INTEGER, excesso de 1/2 centavos e valores maiores, entradas monetárias inválidas, resposta controlada nos dois caminhos, ausência de cliente/reserva/itens parciais e preservação de clientes existentes. Uma regressão verifica especificamente que uma revisão antiga recebe primeiro `409 BOOKING_OFFER_CHANGED`, mesmo se a alteração elevar o total acima do limite. O limite novo não enfraquece a concordância da oferta.

## Arquivos alterados

### Backend — 9 arquivos

| Arquivo | Justificativa |
| --- | --- |
| app/services/booking_services.ts | Soma inteira segura e erro de domínio específico. |
| app/services/booking_creation_service.ts | Validação antes do cliente público e uso do total validado nos dois caminhos. |
| app/controllers/bookings_controller.ts | Mapear o novo erro para 422 controlado. |
| app/controllers/admin_bookings_controller.ts | Mesmo tratamento na criação administrativa. |
| tests/unit/booking_services_price.spec.ts | Dois testes novos dos limites aritméticos. |
| tests/functional/public_booking_creation.spec.ts | Excesso/boundary/rollback e precedência da concordância da oferta. |
| tests/functional/admin_customers_booking.spec.ts | Excesso/boundary e preservação dos dados administrativos. |
| docs/public-booking-creation-api.md | Documentar limite e erro público. |
| docs/admin-booking-management-api.md | Documentar a regra compartilhada e resposta administrativa. |

### Frontend — 4 arquivos

| Arquivo | Justificativa |
| --- | --- |
| src/index.css | Reflow localizado de navegação, cabeçalho, resumo, data, serviços, clientes e configurações. |
| src/components/admin/AdminPanel.tsx | Medir as alturas reais e reservar espaço para a navegação/cabeçalho; cleanup ao desmontar. |
| e2e/real-integration.e2e.ts | R1: matriz de 50 combinações com conteúdo longo, teclado, foco e geometria. |
| docs/admin-booking-dashboard.md | Documentar o comportamento responsivo e a regressão. |

[Manifesto dos 13 arquivos e hashes](correction-manifest.json). Nenhum arquivo temporário, banco, ambiente, lockfile ou evidência entrou no diff dos projetos. git diff --check passa nos dois diffs locais. O whitespace preexistente no diff completo da PR não foi alterado fora do escopo.

## Validações

| Suíte/check | Antes da correção | Resultado após correções |
| --- | --- | --- |
| Backend unitários | 149 | **151 aprovados** |
| Backend funcionais | 241 | **244 aprovados** |
| Frontend Vitest | 375 | **375 aprovados**, 21 arquivos |
| Typecheck backend/frontend | Aprovados | **Aprovados** |
| Lint backend/frontend | Dois avisos antigos no frontend | **Aprovados**, mesmos dois avisos Fast Refresh |
| Build backend/frontend | Aprovados | **Aprovados** |
| Playwright desktop completo | 37 | **38 aprovados**, sem retries |
| Playwright viewport mobile completo | 37 | **38 aprovados**, sem retries |
| R1 final direcionado, desktop e mobile | Ausente | **1+1 aprovados**, 50 combinações em cada |
| Soma agregada | Sonda retornava 500 | **422 controlado** e nenhuma gravação; boundary exato aceito |

As rodadas completas usam o backend corrigido e incluem concordância de preço/nome/duração/serviço removido, múltiplos serviços, concorrência por horário, resposta perdida, privacidade por telefone, sessões, CSRF, setup, administração e calendário. Asserções existentes foram preservadas. Após o último refinamento exclusivamente CSS dos rótulos da barra, R1 foi repetido nos dois projetos, e lint/build do frontend foram repetidos. As matrizes finais, portanto, correspondem ao refinamento final.

As falhas durante desenvolvimento foram investigadas: a primeira matriz ainda apontou Configurações; a checagem adicional identificou a colisão superior a 200% e uma interseção real de 4 px com a área de toque da notificação. Os estilos/medição foram corrigidos. Erros de lint/tipagem dos testes novos também foram corrigidos; nenhum teste foi enfraquecido para ocultar falha. Logs intermediários permanecem nesta pasta; resultados finais estão em final-checks.json, frontend-final-checks.json, e2e-results.json e matrix-final-results.json.

Bancos somente sintéticos: memória para as suítes HTTP/unitárias, SQLite temporário privado para persistência/concorrência/migrations e cópias descartáveis por cenário E2E. O runner confirmou preservação e removeu apenas seus processos/bancos próprios. Não se executaram migrations no banco real. Algumas fixtures de erro/visual têm interceptação declarada; a suíte não implica que todo cenário seja sem simulação.

## Pendências e parecer

B1 e N1 não permanecem bloqueadores no ambiente verificado. As correções estão prontas para revisão e publicação, sem necessidade identificada de refatoração ampla ou alteração de contrato de sucesso. O erro 422 específico é aditivo e está documentado; os consumidores existentes já tratam validação 422 sem reenvio automático.

Continuam as limitações anteriores: dois avisos Fast Refresh; descrições remotas desatualizadas (não alteradas por instrução); rate limiting em memória/por processo; ausência de idempotência/recuperação pública; WhatsApp/Maps pendentes e editor de calendário fora da navegação de produção. Essas funcionalidades não foram ampliadas nesta correção.

Chrome/Linux headless, locale pt-BR, timezone America/Sao_Paulo. Mobile representa viewport, não aparelho real; Safari/Firefox/leitor de tela e certificação WCAG não foram validados. Fonte raiz a 200% é a condição reproduzida, sem reduzir o tamanho escolhido.

Próximo passo: aguardar a revisão do proprietário e autorização explícita para commits/push nas PRs existentes. Depois da publicação, nova revisão técnica conjunta antes de qualquer merge coordenado; merge não autoriza deploy ou migrations em dados reais.
