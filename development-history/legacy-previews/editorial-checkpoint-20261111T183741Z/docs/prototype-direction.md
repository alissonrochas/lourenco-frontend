# Protótipo local — Assinatura Lourenço + Caderno de horários

## Direção aprovada

Marfim #F5F1E8 como tela, azul-marinho #0D1020 como texto/ação e área institucional, dourado #C5A46D como acento decorativo. Grafite e neutros apoiam a hierarquia; dourado não é usado para textos pequenos sobre marfim. Tipografia local Georgia para identidade/editorial e Arial/Helvetica para controles, sem download ou nova dependência. Uma futura família dedicada requer validação de licença e peso.

Abertura tipográfica inteira, sem hero 50/50, seguida de composição tipográfica conceitual da marca, identificada na legenda e sem retrato ou assinatura pessoal. O tratamento de mídia por tenant mantém a alternativa de retrato para fotografia futura autorizada. Sem tesouras decorativas, slogans abstratos, itálicos recorrentes ou animações de rolagem. Serviços têm conteúdo concreto e links que mantêm ?servico=.

## Experiência

- Landing: marca, oferta, CTA Agendar horário, composição tipográfica conceitual e serviços. CTA precisa estar visível em 320/360/390 × 780.
- Agenda: serviço com duração/preço, dia, horários, revisão completa e conclusão simulada. Resumo imediatamente antes da ação inclui serviço, profissional, data, início/fim, duração e valor. Não há cadastro ou seleção do único profissional. O seletor permanece disponível para futura configuração com vários profissionais.
- Painel: data, próximo atendimento, lista cronológica e indicadores secundários. Relógio demonstrativo fixo às 08:30, explicitamente identificado; não representa operação ao vivo.
- Foco: concluir leva ao título do resultado; reiniciar leva ao serviço selecionado. Regiões role=status anunciam disponibilidade, seleção, conclusão e contagem de atendimentos.

## Estabilidade e dados

O formulário inteiro é pré-renderizado. Só BookingQuery lê useSearchParams dentro de uma pequena fronteira Suspense sem conteúdo visual. A seleção pela URL atualiza os controles sem desmontar a agenda. A região de horários reserva espaço para os serviços iniciais. Fixtures são consultadas de maneira síncrona e determinística por readDemoAvailability, sem mostrar carregamento artificial; o wrapper assíncrono getDemoAvailability permanece disponível para compatibilidade. Regras continuam puras em src/domain. Erros locais têm mensagem acessível; integração remota e seus estados assíncronos serão responsabilidade do adaptador futuro. Sem JavaScript, há orientação explícita e não há envio de reservas.

## White-label

TenantConfig separa brand de theme. Cores por papel (canvas/surface/ink/action/onAction/muted/boundary/positive), tipografia, escala de espaçamento, alturas de controle, raios, esquema de cor e metadados de mídia são configuráveis. Shell recebe o tenant por props. Variantes signature/service-first e notebook/spacious fornecem pontos de extensão sem duplicar rotas. O único tenant implementado é Lourenço; as alternativas não são marcas completas. O modelo PostgreSQL, RLS proposto e evolução para servidor não foram alterados.

## Limites

Protótipo local: sem commit, push, deploy, dependências novas, fontes remotas, Supabase ou reservas reais. Fotos e biografia ainda dependem de autorização; a composição conceitual funciona sem esses materiais e não anuncia conteúdo pendente. Todos os valores e clientes são fictícios. A versão publicada não é modificada por estes arquivos locais. O modo export estático continua ativo e o preview lê out/. Resultados e comparação com a auditoria anterior ficam em docs/validation.md.

## Refinamento final local — 11/11/2026

A identidade se concentra no nome da marca sobre uma placa marinho, com uma única linha dourada. O restante permanece silencioso: abertura alinhada à esquerda, título com largura controlada e quebra balanceada, leitura confortável e serviços acessíveis diretamente. Não foram adicionados depoimentos, prêmios, informações comerciais ou imagens reais. A referência ao único profissional aparece uma vez na home, na apresentação.

`brand.headline`, `brand.presentationTitle` e `brand.presentation` guardam o conteúdo por estabelecimento. `theme.media.treatment` alterna entre composição tipográfica e retrato; cores, fontes, raios e espaçamento continuam semânticos. Nenhum texto específico da Lourenço foi acrescentado aos componentes compartilhados.

A agenda mantém controles e estados selecionados validados; a compactação reduz intervalos entre blocos, preenchimento e espaçamento do resumo. Não reduz alvos de toque ou tamanho dos textos. O painel vazio oferece “Ver 12 de novembro”; a confirmação escreve o nome completo do dia com data determinística em UTC. Regras de disponibilidade, seleção automática do profissional, query de serviço e natureza demonstrativa permanecem preservadas.
