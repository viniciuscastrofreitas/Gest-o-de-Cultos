# Checklist de Atualização (Gestão de Culto ICM)

Sempre que uma melhoria, correção visível ou novo recurso for entregue:

1. **Atualizar `utils/appInfo.ts`:**
   - Incrementar `APP_VERSION` (ex.: `2.7.2` → `2.7.3` para ajustes, ou `2.8.0` para novidades).
   - Adicionar um novo bloco no topo de `CHANGELOG_RELEASES` com cards claros em português (alimenta o `WhatsNewModal` exibido dentro do app na primeira abertura após atualizar).
2. **Atualizar o texto contínuo do Manual (`utils/userManualPdfGenerator.ts`):**
   - Integrar a novidade **diretamente no capítulo/aba correspondente** do manual, com redação contínua e natural — **sem** anexar blocos ou listas de "Novidades da Versão" ao final do PDF.
   - Se a estrutura ou o resumo mudar, atualizar também `components/BackupRestore.tsx`.
3. **Verificar compilação e lint** (`compile_applet` + `lint_applet`) antes de concluir.
