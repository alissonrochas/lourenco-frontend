# Triagem operacional de dependências — 15/12/2026

Auditoria atual dos lockfiles preservados: backend 1 crítico/1 baixo; frontend 1 crítico/4 moderados. Relatórios completos backend-audit-current.json/frontend-audit-current.json. CI verde não significa ausência desses avisos: o passo audit é informativo.

cross-spawn instalado 7.0.6 possui avisos de injeção em Windows; minimatch possui avisos distintos de padrões/cache. Cadeias incluem ferramentas CLI/build/lint; não foi demonstrado vetor HTTP público pelo código da aplicação, mas não foi provada ausência de risco. O código entregue ao navegador e a cadeia de build são superfícies diferentes; não descartar o risco só porque produção proposta é Linux.

Consulta à registry retornou cross-spawn latest 8.0.0. Não aplicar override de major, audit fix --force ou atualização ampla às cegas. PR de segurança separada deve identificar a menor versão corrigida compatível e as consumidoras (npm explain em JSON), revisar changelog/engines/exports, atualizar apenas manifest/lock necessários em novo worktree e validar build/dev/CLI, unitários/funcionais, E2E, audit completo/produção e instalação de produção. Windows exige validação específica se continuar sendo plataforma suportada do operador/build. Registrar risco residual se atualização exigir mudança maior; manter decisão explícita antes de lançar.

Nenhuma dependência ou lockfile foi modificada nesta consolidação. Esse trabalho não é autorização para liberar produção; patch e revisão continuam pendentes em PR própria, sem misturar mudanças de funcionalidades ou infraestrutura.
