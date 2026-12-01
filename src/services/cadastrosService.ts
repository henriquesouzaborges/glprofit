import { saveDocToFirestore } from './firebaseDbService';
import { AuditMetadataFields, CompanyLocation } from '../types';

export interface AuditActorContext {
  companyId: string;
  actorId: string;
}

export function buildAuditFieldsForCreate(
  ctx: AuditActorContext,
  ativo: boolean = true
): AuditMetadataFields {
  const now = new Date().toISOString();
  return {
    companyId: ctx.companyId,
    createdAt: now,
    updatedAt: now,
    createdBy: ctx.actorId,
    updatedBy: ctx.actorId,
    ativo,
  };
}

export function buildAuditFieldsForUpdate<T extends Partial<AuditMetadataFields>>(
  existing: T,
  ctx: AuditActorContext,
  overrideAtivo?: boolean
): AuditMetadataFields {
  const now = new Date().toISOString();
  return {
    companyId: existing.companyId || ctx.companyId,
    createdAt: existing.createdAt || now,
    updatedAt: now,
    createdBy: existing.createdBy || ctx.actorId,
    updatedBy: ctx.actorId,
    ativo: overrideAtivo !== undefined ? overrideAtivo : existing.ativo !== false,
  };
}

export async function saveSingleCadastroDoc<T extends { id: string }>(
  collectionName: string,
  docData: T
): Promise<void> {
  await saveDocToFirestore(collectionName, docData);
}

export async function saveCompanyLocationWithSinglePrincipal(
  locationToSave: CompanyLocation,
  allCompanyLocations: CompanyLocation[],
  ctx: AuditActorContext
): Promise<CompanyLocation[]> {
  const updatedList: CompanyLocation[] = [];

  if (locationToSave.principal) {
    for (const existing of allCompanyLocations) {
      if (existing.id !== locationToSave.id && existing.principal) {
        const demoted: CompanyLocation = {
          ...existing,
          ...buildAuditFieldsForUpdate(existing, ctx),
          principal: false,
        };
        await saveDocToFirestore('locations', demoted);
        updatedList.push(demoted);
      }
    }
  }

  await saveDocToFirestore('locations', locationToSave);
  return updatedList;
}

export function generateCadastroId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${rand}`;
}
