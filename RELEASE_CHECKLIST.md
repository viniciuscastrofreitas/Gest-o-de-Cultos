# Checklist de Atualização (Gestão de Culto ICM)

Sempre que uma melhoria, correção visível ou novo recurso for entregue:

1. **Atualizar `utils/appInfo.ts`:**
   - Incrementar `APP_VERSION` (ex.: `2.6.0` → `2.6.1` para correções, ou `2.7.0` para novidades).
   - Adicionar um novo bloco no topo de `CHANGELOG_RELEASES` com cards claros em português.
   - Esse único arquivo alimenta automaticamente:
     - Os **cards de "Novidades"** (`WhatsNewModal`) exibidos na primeira abertura após atualizar.
     - O quadro **"Novidades da Versão"** dentro do **Manual do Usuário em PDF**.
2. **Atualizar o guia do Manual (`utils/userManualPdfGenerator.ts`):**
   - Sempre que mudar o fluxo de alguma aba, ajustar a descrição da aba correspondente e, se aplicável, o resumo em `components/BackupRestore.tsx`.
3. **Verificar compilação e lint** (`compile_applet` + `lint_applet`) antes de concluir.
