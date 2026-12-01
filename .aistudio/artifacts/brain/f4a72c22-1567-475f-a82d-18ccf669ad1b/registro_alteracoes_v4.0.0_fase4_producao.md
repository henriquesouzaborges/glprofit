# Registro de Alterações — Versão v4.0.0 (Fase 4 — Correções e Ajustes Finais em Produção)

**Data de Liberação:** 17/11/2026  
**Build:** `20261117.01`  
**Versão Anterior:** `v2.6.14` → **Versão Atual:** `v4.0.0`

---

## Resumo Executivo

Atualização maior (`v4.0.0`) consolidando os **10 itens técnicos da Fase 4** para estabilidade, segurança multi-tenant, conformidade e experiência final em produção do sistema **GL PRO FIT Enterprise Suite**:

1. **Cadastro de Empresa & E-mail de Boas-Vindas (`server.ts`, `App.tsx`, `EmpresasClientesTab.tsx`, `firestore.rules`):**
   - Criação das rotas `POST /api/empresas/provision` e `POST /api/empresas/resend-welcome` no servidor Express com Firebase Admin SDK e sanitização completa de campos `undefined`.
   - Em caso de falha no disparo de e-mail transacional, o cadastro permanece íntegro e exibe alerta amigável ao ADM Master com botão **"Reenviar e-mail"** diretamente no card da empresa.
   - Mensagens técnicas mantidas exclusivamente nos logs do servidor/console, exibindo ao operador apenas *"Não foi possível concluir o cadastro. Tente novamente em instantes."* quando houver falha.

2. **Login por UID sem Alerta Falso & Alteração Segura de E-mail (`LoginPage.tsx`, `MinhaContaModal.tsx`, `Header.tsx`, `ConfiguracoesTab.tsx`, `firebase.ts`):**
   - Resolução de perfil baseada no UID autenticado no Firebase Auth (`users/{uid}`, `system_users/{uid}`), eliminando qualquer alerta indevido de mudança de e-mail durante o login comum.
   - Inclusão do modal dedicado **"Alterar E-mail da Conta"** (`MinhaContaModal.tsx`) acessível pelo menu de perfil no cabeçalho e em Configurações, exigindo senha atual via `reauthenticateAndUpdateEmail`.

3. **Recuperação de Senha Oficial (`EsqueciSenhaModal.tsx`, `firebase.ts`):**
   - Fluxo conectado estritamente a `sendPasswordResetEmail` do Firebase Authentication, sem exibição de senhas ou códigos em tela, estado ou console.
   - Resposta neutra e segura em todos os cenários: *"Se este e-mail estiver cadastrado, você receberá as instruções em instantes."*

4. **Redefinição de Senha e Aceitação no Login (`LoginPage.tsx`, `server.ts`, `firebase.ts`):**
   - Links apontando corretamente para `authDomain` / `projectId` oficiais, prevenção de contas duplicadas no backend e sincronização imediata do registro por UID no Firestore após login bem-sucedido com a nova senha.

5. **Botão "Continuar com o Google" Oficial (`LoginPage.tsx`, `GoogleAuthModal.tsx`, `firebase.ts`):**
   - Substituição visual pelo padrão oficial Google Sign-in: altura `40px`, fundo branco, borda `#747775`, cantos arredondados, logotipo oficial SVG "G" colorido e rótulo *"Continuar com o Google"*, conectado a `signInWithPopup(auth, googleProvider)`.

6. **Tratamento Silencioso de Conexão & Regras Multi-Tenant (`firestore.rules`, `firebaseDbService.ts`, `App.tsx`, `DatabaseStatusBadge.tsx`, `PlanosServicosView.tsx`, `VbSportPayTab.tsx`):**
   - Regras de segurança do Firestore atualizadas com suporte explícito aos papéis `'empresa'` e `'student'`, isolamento por `companyId` e proteção de campos críticos.
   - Implementação de até 3 retentativas automáticas em segundo plano (`1200ms`, `2500ms`, `5000ms`) antes de sinalizar erro na interface, exibindo mensagem amigável (*"Não conseguimos carregar os dados agora. Verifique sua conexão."*) e removendo mensagens técnicas em português claro.
   - Proteção de sincronização automática no `App.tsx` condicionada à hidratação inicial (`hydratedCollectionsRef`) de cada coleção.

7. **Upload de Logomarca & Renderização Dinâmica (`imageUpload.ts`, `Header.tsx`, `EmpresasClientesTab.tsx`, `ConfiguracoesTab.tsx`):**
   - Utilitário `processCompanyLogoFile` com validação estrita de formato (`PNG`, `JPG`, `WEBP`) e tamanho máximo de `2MB`, otimizando via `<canvas>` para base64 leve e persistindo `logoUrl` no documento da empresa.
   - Remoção do espaço reservado pontilhado no cabeçalho: exibição dinâmica da `<img src={clientLogo} />` com fallback automático para a marca oficial **GL PRO FIT**.

8. **Cadastro de Aluno via Link B2B & Portal do Aluno (`CadastroPage.tsx`, `studentInviteService.ts`, `InicioTab.tsx`, `server.ts`):**
   - Validação de token e `companyId` da URL (endpoint `GET /api/cadastro/validate-link` + verificação local/nuvem). Links inválidos exibem *"Este link de cadastro é inválido. Solicite um novo à academia."* e bloqueiam a submissão.
   - Gravação obrigatória de `companyId` e `role: 'student'` nas coleções `users`, `system_users`, `students` e `company_student_links` dentro da janela autenticada de cadastro.
   - Usuários com papel `student` visualizam exclusivamente o **Portal do Aluno**, sem acesso a painéis administrativos ou empresariais.

9. **Isolamento Completo ADM Master vs. Empresas e Alunos (`userService.ts`, `partnerSchoolLicenseService.ts`, `NovoUsuarioModal.tsx`, `EditarUsuarioModal.tsx`, `ConfiguracoesTab.tsx`, `InicioTab.tsx`):**
   - Limpeza de usuários fictícios mantendo apenas o operador raiz **GL PRO FIT ADM** (`glprofit.adm@gmail.com`).
   - Ocultação completa de atalhos, abas, botões de reset demo e listagens do ADM Master quando o usuário logado possui papel `empresa`, operador subalterno ou `student`.

10. **Proteção do Botão "Ativar/Desativar" no Perfil da Empresa (`EmpresasClientesTab.tsx`, `App.tsx`, `server.ts`, `firestore.rules`):**
    - Remoção total do botão de ativação/desativação quando o usuário não é ADM Master ou está visualizando a própria empresa logada (`activeCompanyId`) ou a matriz (`matriz-gl-pro-fit`).
    - Bloqueio server-side (`PATCH /api/empresas/:empresaId/status` retornando HTTP `403`) e trava nas regras do Firestore contra auto-alteração de status.

---

## Arquivos Impactados

- **Backend & Regras:** `server.ts`, `firestore.rules`, `firebase-blueprint.json`
- **Serviços & Utilitários:** `src/lib/firebase.ts`, `src/lib/imageUpload.ts`, `src/services/firebaseDbService.ts`, `src/services/userService.ts`, `src/services/partnerSchoolLicenseService.ts`, `src/services/studentInviteService.ts`, `src/types.ts`
- **Componentes & Telas:** `src/App.tsx`, `src/components/LoginPage.tsx`, `src/components/CadastroPage.tsx`, `src/components/Header.tsx`, `src/components/DatabaseStatusBadge.tsx`, `src/components/modals/EsqueciSenhaModal.tsx`, `src/components/modals/GoogleAuthModal.tsx`, `src/components/modals/MinhaContaModal.tsx`, `src/components/modals/NovoUsuarioModal.tsx`, `src/components/modals/EditarUsuarioModal.tsx`, `src/components/tabs/EmpresasClientesTab.tsx`, `src/components/tabs/InicioTab.tsx`, `src/components/tabs/ConfiguracoesTab.tsx`, `src/components/tabs/VbSportPayTab.tsx`, `src/components/tabs/AvaliacoesFisicasTab.tsx`, `src/components/tabs/financeiro/PlanosServicosView.tsx`
- **Versionamento & Testes:** `package.json`, `src/version.ts`, `tests/phase4.test.ts`

---

## Validações Executadas

- Deploy atualizado das regras de segurança (`firestore.rules`) via `DeployRules`.
- Execução da suíte de testes automatizados (`npm test`, incluindo `tests/phase4.test.ts`, `tests/rules.test.ts`, `tests/calculos.test.ts`).
- Verificação de compilação e tipagem TypeScript/Vite (`compile_applet` e `lint_applet`).
