# Registro de Alterações — Versão v4.0.6 (GL PRO FIT)

**Data de Liberação:** 18/11/2026  
**Build:** `20261118.02`  
**Status:** Estável  

---

## Resumo Executivo

A versão **v4.0.6** corrige a exibição indevida do alerta global `"Não conseguimos carregar os dados agora. Verifique sua conexão."` quando os dados principais da aplicação já estavam carregados com sucesso.

---

## Diagnóstico da Causa Raiz

1. **Disparo de erro global por coleções sem regra declarada:** O serviço de notificações (`notificationService.ts`) e sincronizações em segundo plano gravavam nas coleções `notifications`, `student_evaluations`, `student_diet_plans` e `partner_school_licenses`, que ainda não possuíam regras explícitas em `firestore.rules` e caíam no bloqueio padrão (`allow read, write: if false`).
2. **Classificação genérica de falhas em `firebaseDbService.ts`:** Qualquer erro capturado em operações ou listeners do Firestore (inclusive `permission-denied` ou escrita antes da hidratação de `auth.currentUser`) atualizava o estado global `dbStatus.error` para `FRIENDLY_CONNECTION_ERROR`.
3. **Sondagem única de inicialização:** `initializeDatabase()` realizava apenas uma tentativa imediata em `test/connection`, sem retentativas silenciosas para oscilações rápidas de inicialização (especialmente em navegadores móveis) e sem listener automático de reconexão `online`.
4. **Papel `empresa` ausente em listener:** O serviço `folhaPontoService.ts` não incluía o papel `'empresa'` na lista de perfis autorizados para assinatura da folha de ponto.

---

## Alterações Implementadas

### 1. Classificação de Conectividade, Guardas de Autenticação e Retentativas (`src/services/firebaseDbService.ts`)
- Adicionada a função `isConnectivityError(error)` para distinguir falhas reais de rede/transporte (`unavailable`, `deadline-exceeded`, `aborted`, `client is offline`, `network`, `failed to fetch`, `timeout`) de erros de permissão (`permission-denied`, `unauthenticated`).
- Protegidas as operações `saveDocToFirestore`, `deleteDocFromFirestore` e `syncCollectionToFirestore` com verificação explícita de `auth?.currentUser`.
- Atualizados `fetchCollectionFromFirestore` e `subscribeToFirestoreCollection` para só alterar `dbStatus.error` com `FRIENDLY_CONNECTION_ERROR` diante de falhas reais de conectividade após as retentativas silenciosas.
- Atualizado `initializeDatabase()` com deduplicação (`bootProbeInFlight`) e 3 tentativas silenciosas (`0ms`, `1200ms`, `2500ms`), além de listener automático no evento `window.addEventListener('online', ...)` para limpar o banner assim que a conexão retorna.

### 2. Cobertura Completa de Regras e Blueprint (`firestore.rules`, `firebase-blueprint.json`)
- Adicionadas entidades e caminhos faltantes ao `firebase-blueprint.json`: `StudentEvaluation` (`/student_evaluations/{evaluationId}`), `StudentDietPlan` (`/student_diet_plans/{planId}`) e `PartnerSchoolLicense` (`/partner_school_licenses/{licenseId}`), complementando `/notifications/{notificationId}`.
- Adicionadas regras explícitas em `firestore.rules` para `notifications`, `student_evaluations`, `student_diet_plans` e `partner_school_licenses` com validação de ID (`isValidId`), autenticação (`isSignedIn`), checagem de papéis (`hasRole`) e isolamento multi-tenant (`matchesOptionalTenant`).

### 3. Alinhamento de Papéis e Prevenção de Rejeições Não Tratadas (`src/services/folhaPontoService.ts`, `src/services/tabSettingsService.ts`, `src/services/studentService.ts`, `src/App.tsx`)
- Adicionado o papel `'empresa'` aos perfis elegíveis nos listeners de `folhaPontoService.ts`.
- Garantida a captura segura de promessas (`.catch`) em sincronizações assíncronas de `tabSettingsService.ts`, `studentService.ts` e operações de planos em `src/App.tsx`.
- Atualizado o banner global em `src/App.tsx` para renderizar `dbStatus.error` dinamicamente e exibir feedback de sucesso (`"Conexão com a nuvem restabelecida!"`) ao usar o botão **Tentar Reconectar**.

### 4. Controle de Versão (`src/version.ts`, `package.json`)
- Versão incrementada de `v4.0.5` para `v4.0.6` (`buildNumber: 20261118.02`).

---

## Arquivos Afetados
- `src/services/firebaseDbService.ts`
- `src/services/folhaPontoService.ts`
- `src/services/tabSettingsService.ts`
- `src/services/studentService.ts`
- `src/App.tsx`
- `firestore.rules`
- `firebase-blueprint.json`
- `src/version.ts`
- `package.json`

## Validações Executadas
- Deploy das regras de segurança atualizadas no Firestore (`firestore.rules`).
- Compilação de produção (`compile_applet`) e checagem de tipos/sintaxe (`lint_applet`).
