# Registro de Alterações — v4.0.18

**Data:** 23/11/2026  
**Build:** `20261123.10`  
**Versão:** `v4.0.18`

---

## 1. Objetivo da Alteração
Atender à solicitação do usuário para o **Perfil do Aluno**:
- Posicionar a **logomarca da empresa cliente em destaque principal** (`68px` de altura × `189px` de largura máxima).
- Exibir a **logomarca da GL PRO FIT com exatamente 1/4 (25%) do tamanho** em relação à logomarca da empresa cliente (`17px` de altura × `47.25px` de largura máxima).

---

## 2. Arquivos Modificados

1. **`/src/components/GLProFitLogo.tsx`**
   - Adicionado o tamanho `'xs'` (`{ width: 45, height: 17 }`, resultando em `maxWidth: 47.25px` = `189px / 4` e `height: 17px` = `68px / 4`) e a propriedade opcional `style?: React.CSSProperties` para permitir dimensionamento exato de 1/4 na variante `official`.

2. **`/src/components/Header.tsx`**
   - No perfil do aluno (`isStudentRole(currentUser?.role)`), a identidade visual do cabeçalho prioriza a **logomarca da Empresa Cliente em destaque** à esquerda (`h-[68px] w-auto max-w-[189px]`) e renderiza a logomarca **GL PRO FIT** ao lado com **1/4 do tamanho** (`size="xs"`, `h-[17px] w-auto max-w-[47.25px]`).
   - Nos demais perfis (Administrador Master, Empresa Cliente, Operadores), mantém-se a proporção 1:1 (`68px × 189px`).

3. **`/src/components/tabs/InicioTab.tsx`**
   - No card principal **"Meu Perfil"** do Portal do Aluno, adicionado o bloco de identidade visual com a logomarca da Empresa Cliente em destaque (`68px × 189px`) e a logomarca da GL PRO FIT com 1/4 do tamanho (`17px × 47.25px`).

4. **`/src/services/studentInviteService.ts` & `/src/App.tsx`**
   - Aprimorada a resolução automática da empresa cliente vinculada ao aluno (`resolveActiveEmpresaForUser` e sincronização de `companyId`/`empresaId` via ficha do aluno e `company_student_links`) para garantir o carregamento imediato do `logoUrl` da empresa cliente no perfil do aluno.

5. **`/src/version.ts` & `/package.json`**
   - Versão incrementada de `v4.0.17` para `v4.0.18` (`buildNumber: 20261123.10`).

---

## 3. Validações Executadas
- `compile_applet` (Vite production build): Compilado sem erros.
- `lint_applet` (`tsc --noEmit`): Zero erros de tipagem TypeScript.
