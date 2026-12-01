# Registro de Alterações — GL PRO FIT v4.0.2

**Data:** 17 de Novembro de 2026  
**Build:** `20261117.03`  
**Status:** Estável (`stable`)  
**Escopo:** Apresentação CSS exclusivamente (sem alterações em componentes `.tsx`, serviços, backend, Firebase ou regras do Firestore)

---

## 1. Objetivo

Padronizar os efeitos visuais de destaque ao passar o cursor e interações de acessibilidade em toda a interface do sistema **GL PRO FIT**, seguindo integralmente o briefing técnico enviado (`BRIEFING_EFEITOS_CURSOR`):

1. **Destaque de cards no hover:** Elementos com `rounded-xl`, `rounded-2xl` ou `rounded-3xl` elevam `3px` (`translateY(-3px)`), recebem sombra azul suave (`0 22px 40px -22px rgba(42, 88, 200, .55)`) e borda azul translúcida (`rgba(42, 88, 200, .35)`).
2. **Cursor interativo (`pointer`):** Aplicado em `button`, `a`, `[role="tab"]` e `select`.
3. **Cursor desabilitado (`not-allowed`):** Aplicado em `button:disabled` e `[aria-disabled="true"]`.
4. **Resposta tátil ao clique:** Botões ativos reduzem levemente a escala ao serem pressionados (`scale(.98)`).
5. **Transições suaves:** Curva `cubic-bezier(.2, .8, .2, 1)` de `180ms` a `250ms` em botões, links, abas, campos de formulário e cards.
6. **Acessibilidade via teclado (`:focus-visible`):** Contorno visível azul (`2px solid #5B8DFF`, `outline-offset: 2px`).
7. **Movimento reduzido (`prefers-reduced-motion: reduce`):** Desativa transições e deslocamentos mantendo os cursores funcionais.

---

## 2. Arquivos Alterados

| Arquivo | Descrição da Alteração |
| :--- | :--- |
| `src/index.css` | Inserido no final do arquivo o bloco CSS padronizado de efeitos de cursor, transições e `:focus-visible`, preservando todas as diretivas e regras preexistentes. |
| `src/version.ts` | Versão atualizada de `v4.0.1` para `v4.0.2`, `buildNumber` atualizado para `20261117.03` e inclusão do registro no topo do `changelog`. |
| `package.json` | Campo `"version"` sincronizado para `"4.0.2"`. |
| `tests/phase4.test.ts` | Atualizada a asserção de sincronização de versão para `4.0.2` / `v4.0.2`. |

**Observação:** Nenhum componente `.tsx`, serviço, backend (`server.ts`), configuração Firebase ou regra do Firestore (`firestore.rules`) foi modificado. Também foi verificado via busca no código-fonte que nenhum modal utiliza classes de posicionamento baseadas em `translate-x-1/2` ou `translate-y-1/2` combinadas com `rounded-xl`/`2xl`/`3xl`.

---

## 3. Validações Executadas

- **`npm run lint` (`tsc --noEmit`):** Concluído com **0 erros**.
- **`npm run build` (`vite build` / `compile_applet`):** Compilação de produção concluída com **sucesso**.
- **`npm test` (`vitest run`):** 3 suítes de testes e **19/19 testes aprovados** após o incremento de versão.

---

## 4. Como Reverter

Para reverter exclusivamente os efeitos de cursor sem afetar funcionalidades:

1. Abrir `src/index.css` e remover o bloco delimitado pelo comentário `EFEITOS DE CURSOR — destaque ao passar o mouse` até o final do arquivo (`:focus-visible`).
2. Opcionalmente, atualizar a versão corrente em `src/version.ts` e `package.json`.
