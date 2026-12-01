import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Validação de Regras de Segurança (firestore.rules)', () => {
  const rulesPath = path.join(process.cwd(), 'firestore.rules');
  const rulesContent = fs.readFileSync(rulesPath, 'utf-8');

  it('Deve conter declaração de versão 2 do Firestore Rules', () => {
    expect(rulesContent).toContain("rules_version = '2';");
  });

  it('Deve bloquear atributo password em documentos do incoming', () => {
    expect(rulesContent).toContain("!('password' in request.resource.data)");
  });

  it('Deve verificar papel de admin para coleção empresas_clientes', () => {
    expect(rulesContent).toContain('match /empresas_clientes/{empresaId}');
    expect(rulesContent).toContain('userRole() == "admin"');
  });

  it('Deve exigir consentLgpd == true na criação de alunos', () => {
    expect(rulesContent).toContain('request.resource.data.consentLgpd == true');
  });

  it('Deve restringir visualização de avaliações físicas e checkins de saúde para recepção, financeiro e alunos terceiros', () => {
    expect(rulesContent).toContain('match /physical_assessments/{assessmentId}');
    expect(rulesContent).toContain('match /wellness_checkins/{checkinId}');
    expect(rulesContent).toContain('userRole() in ["admin", "empresa", "gerente", "treinador"]');
  });

  it('Deve exigir companyId e isolamento multi-tenant para users e students', () => {
    expect(rulesContent).toContain('match /users/{userId}');
    expect(rulesContent).toContain('hasValidCompanyId(incoming())');
    expect(rulesContent).toContain('matchesUserTenant(');
  });

  it('Deve conter negação padrão por padrão (default deny)', () => {
    expect(rulesContent).toContain('match /{document=**}');
    expect(rulesContent).toContain('allow read, write: if false;');
  });

  it('Deve proteger as 8 coleções da Tarefa B com isolamento de companyId, papéis corretos e bloqueio de exclusão física', () => {
    const taskBCollections = [
      'match /plans/{planId}',
      'match /contract_templates/{templateId}',
      'match /student_contracts/{contractId}',
      'match /locations/{locationId}',
      'match /goals/{goalId}',
      'match /payment_methods/{methodId}',
      'match /modalities/{modalityId}',
      'match /services/{serviceId}',
    ];

    for (const block of taskBCollections) {
      expect(rulesContent).toContain(block);
    }

    // Recepção não pode escrever em plans, templates, locations, goals, payment_methods, modalities ou services
    const plansBlock = rulesContent.slice(
      rulesContent.indexOf('match /plans/{planId}'),
      rulesContent.indexOf('match /contract_templates/{templateId}')
    );
    expect(plansBlock).toContain("hasRole(['admin', 'empresa', 'gerente'])");
    expect(plansBlock).not.toContain("'recepcao'");
    expect(plansBlock).toContain('matchesUserTenant(existing())');
    expect(plansBlock).toContain('matchesUserTenant(incoming())');
    expect(plansBlock).toContain('isValidPlanPayload(incoming())');
    expect(plansBlock).toContain('allow delete: if false;');

    // student_contracts permite criação por recepcao mas é imutável (update, delete: if false)
    const contractsBlock = rulesContent.slice(
      rulesContent.indexOf('match /student_contracts/{contractId}'),
      rulesContent.indexOf('match /locations/{locationId}')
    );
    expect(contractsBlock).toContain("hasRole(['admin', 'empresa', 'gerente', 'recepcao'])");
    expect(contractsBlock).toContain('allow update, delete: if false;');

    // payment_methods e services permitem escrita adicional por financeiro
    const paymentBlock = rulesContent.slice(
      rulesContent.indexOf('match /payment_methods/{methodId}'),
      rulesContent.indexOf('match /modalities/{modalityId}')
    );
    expect(paymentBlock).toContain("hasRole(['admin', 'empresa', 'gerente', 'financeiro'])");
    expect(paymentBlock).toContain('allow delete: if false;');

    const servicesBlock = rulesContent.slice(
      rulesContent.indexOf('match /services/{serviceId}'),
      rulesContent.indexOf('match /additional_services/{serviceId}')
    );
    expect(servicesBlock).toContain("hasRole(['admin', 'empresa', 'gerente', 'financeiro'])");
    expect(servicesBlock).toContain('allow delete: if false;');
  });

  it('Deve bloquear qualquer leitura/escrita cliente na coleção ai_usage', () => {
    expect(rulesContent).toContain('match /ai_usage/{uid}');
    const aiUsageBlock = rulesContent.slice(rulesContent.indexOf('match /ai_usage/{uid}'));
    expect(aiUsageBlock).toContain('allow read, write: if false;');
  });

  it('Deve proteger coleções operacionais e clínicas do ecossistema completo com isValidId e isolamento por tenant', () => {
    const ecosystemCollections = [
      'match /assessment_sub_records/{recordId}',
      'match /folha_eventos/{docId}',
      'match /professor_commitments/{commitmentId}',
      'match /elenco_groups/{groupId}',
      'match /team_tasks/{taskId}',
      'match /lesson_plans/{planId}'
    ];

    for (const block of ecosystemCollections) {
      expect(rulesContent).toContain(block);
    }

    const subRecordsBlock = rulesContent.slice(
      rulesContent.indexOf('match /assessment_sub_records/{recordId}'),
      rulesContent.indexOf('match /wellness_checkins/{checkinId}')
    );
    expect(subRecordsBlock).toContain('isValidId(recordId)');
    expect(subRecordsBlock).toContain('matchesOptionalTenant(');
    expect(subRecordsBlock).toContain('isOwnStudentRecord(existing())');

    const settingsBlock = rulesContent.slice(
      rulesContent.indexOf('match /system_settings/{settingId}'),
      rulesContent.indexOf('match /notifications/{notificationId}')
    );
    expect(settingsBlock).toContain('allow list: if isSystemAdmin();');
    expect(settingsBlock).toContain("settingId == 'nutricao_notify_' + request.auth.uid");
    expect(settingsBlock).toContain("settingId == 'wellness_thresholds_' + userCompanyId()");
    expect(settingsBlock).toContain("settingId == 'pay_pix_config_' + userCompanyId()");

    const tenantScopedCollections = [
      ['match /workouts/{workoutId}', 'match /physical_assessments/{assessmentId}'],
      ['match /pay_recurring/{chargeId}', 'match /recurring_charges/{chargeId}'],
      ['match /comandas/{comandaId}', 'match /products/{productId}'],
      ['match /additional_services/{serviceId}', 'match /classes/{classId}'],
      ['match /classes/{classId}', 'match /crm_activities/{activityId}'],
      ['match /whatsapp_chats/{chatId}', 'match /whatsapp_messages/{msgId}'],
      ['match /lesson_plans/{planId}', 'match /folha_teachers/{docId}']
    ];
    for (const [startMarker, endMarker] of tenantScopedCollections) {
      const block = rulesContent.slice(rulesContent.indexOf(startMarker), rulesContent.indexOf(endMarker));
      expect(block).toContain('matchesOptionalTenant(existing())');
      expect(block).toContain('matchesOptionalTenant(incoming())');
    }

    const auditBlock = rulesContent.slice(
      rulesContent.indexOf('match /security_audit_logs/{logId}'),
      rulesContent.indexOf('match /ai_usage/{uid}')
    );
    expect(auditBlock).toContain('isValidAuditLogPayload(incoming())');
  });

  it('Deve permitir que proprietários/gestores da empresa cadastrem equipe no próprio tenant sem escalação para admin', () => {
    expect(rulesContent).toContain('function sysUserDocData()');
    expect(rulesContent).toContain("request.auth.token.email.lower() == 'glprofit.adm@gmail.com'");
    const usersBlock = rulesContent.slice(
      rulesContent.indexOf('match /users/{userId}'),
      rulesContent.indexOf('match /system_users/{userId}')
    );
    expect(usersBlock).toContain("incoming().role != 'admin'");
    expect(usersBlock).toContain('isCompanyOwnerByEmail(incoming().companyId)');

    const folhaTeachersBlock = rulesContent.slice(
      rulesContent.indexOf('match /folha_teachers/{docId}'),
      rulesContent.indexOf('match /folha_turmas/{docId}')
    );
    expect(folhaTeachersBlock).toContain('isCompanyOwnerByEmail(incoming().companyId)');
  });
});

