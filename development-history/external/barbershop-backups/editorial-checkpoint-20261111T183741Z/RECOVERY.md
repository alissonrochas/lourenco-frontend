# Recuperação do checkpoint editorial

Backup criado ANTES do commit. Commit base: `fa0e926c1e945e9b4f432df4dc149811a4c0df1f`. Sem node_modules, artefatos, .git ou arquivos .env*. Inclui documentação e a skill local frontend-design. Não contém histórico Git completo.

Integridade: extração integral em diretório temporário com SHA-256 de cada arquivo; patch aplicado com sucesso a uma cópia de git archive do commit base, reproduzindo todos os arquivos versionados incluídos.

## Recuperar fontes sem tocar nas branches existentes

Escolha um diretório novo e vazio e extraia o snapshot:

```bash
mkdir /tmp/lourenco-editorial-recuperado
tar -xzf /home/sid/barbershop-backups/editorial-checkpoint-20261111T183741Z/editorial-state.tar.gz -C /tmp/lourenco-editorial-recuperado
```

Os hashes de cada arquivo ficam em manifest.json. .env.example é excluído por precaução e pode ser obtido do Git; não há credenciais necessárias para a demo.

## Reconstituir o estado pré-checkpoint com Git

Execute futuramente no repositório original, usando caminho e branch novos:

```bash
git worktree add -b recovery/editorial-pre-checkpoint /tmp/lourenco-editorial-recovery fa0e926c1e945e9b4f432df4dc149811a4c0df1f
git -C /tmp/lourenco-editorial-recovery apply --check /home/sid/barbershop-backups/editorial-checkpoint-20261111T183741Z/refinement.patch
git -C /tmp/lourenco-editorial-recovery apply /home/sid/barbershop-backups/editorial-checkpoint-20261111T183741Z/refinement.patch
tar -xzf /home/sid/barbershop-backups/editorial-checkpoint-20261111T183741Z/editorial-state.tar.gz -C /tmp/lourenco-editorial-recovery .agents/skills/frontend-design/SKILL.md .agents/skills/frontend-design/LICENSE.txt .agents/skills/frontend-design/SOURCE.json
```

Isso recria as oito alterações locais sobre o HEAD anterior, sem reescrever histórico, descartar arquivos ou alterar main/preview. A skill é recuperada apenas localmente. Para apenas consultar o commit antigo sem refinamento, use outro worktree com `git worktree add --detach /tmp/lourenco-antes-do-refinamento fa0e926c1e945e9b4f432df4dc149811a4c0df1f`.
