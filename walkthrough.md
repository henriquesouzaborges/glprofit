# Security Summary

**Reviewed Files**: 12
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Cross-Tenant Cloud Rules | `firestore.rules` | 480-950 | Several operational and commercial collections allowed broad `read` or `write` checks for any signed-in user or any staff role without verifying tenant boundaries on list, get, update, and delete. | High | Fixed | Split permissions into explicit `get`, `list`, `create`, `update`, and `delete` checks with `matchesOptionalTenant(...)` across all operational, commercial, WhatsApp, CRM, workout, and lesson plan collections. |
| Health & Clinical Data Isolation | `firestore.rules`, `src/App.tsx` | 506-660, 1593 | The `financeiro` role had read access to student health, wellness, diet, and physical assessment records in client listeners and database rules. | High | Fixed | Removed `financeiro` from clinical and workout collections (`workouts`, `physical_assessments`, `assessment_sub_records`, `wellness_checkins`, `elenco_groups`, `student_evaluations`, `student_diet_plans`) in both `App.tsx` and `firestore.rules`. |
| System Settings & Tenant Pix Config Exposure | `firestore.rules`, `src/App.tsx`, `src/components/tabs/VbSportPayTab.tsx` | 730-752, 1359, 85-115 | `App.tsx` listed the entire `system_settings` collection, requiring open collection listing, and payment/Pix settings could collide on a shared document ID. | High | Fixed | Changed `App.tsx` to read only `system_settings/general`, locked `allow list` to system administrators, and isolated Pix settings to `pay_pix_config_{companyId}` with per-company rules. |
| Unsafe URL Handling (`javascript:` Links) | `src/components/tabs/VbSportPayTab.tsx`, `src/components/tabs/treino/ExerciseCatalogView.tsx` | 219-240, 145-165 | Payment links and exercise video URLs were accepted and rendered into anchor `href` attributes without checking the protocol scheme. | Medium | Fixed | Added `sanitizeExternalHttpUrl` and `sanitizeOptionalVideoUrl` to accept only valid `http:` and `https:` URLs before saving or rendering links. |
| Unfiltered Fallback Sync & Unscoped Writes | `src/App.tsx`, `src/components/tabs/treino/PlanoTreinoView.tsx`, `src/services/whatsappService.ts`, `src/services/notificationService.ts` | 1924-2120, 75-145 | When a scoped company session lacked an active company ID, batch sync helpers could fall back to syncing unscoped state or static seed items. | Medium | Fixed | Blocked batch fallback writes whenever a non-master session lacks an active `companyId`, scoped `lesson_plans` listeners by company ID, and stamped `companyId`/`empresaId` on WhatsApp and notification records. |
| Unbounded Audit Logs & HTML Email Interpolation | `src/services/securityService.ts`, `firestore.rules`, `server.ts` | 48-78, 256-262, 81-120 | Audit logs had no field size validation in rules or client sanitizer, and the welcome email HTML interpolated company and user display strings directly. | Medium | Fixed | Added `isValidAuditLogPayload` in `firestore.rules`, truncated and stripped unsafe fields in `securityService.ts`, and applied `escapeHtml` to all interpolated fields in `sendTransactionalWelcomeEmail`. |
| Server Input Validation, Headers & Revoked Sessions | `server.ts` | 75-80, 184-235, 281-286, 478, 581-630 | Deactivated staff accounts with cached tokens could still resolve stale token claims in `/api/team/users` and AI routes, entity IDs lacked format checks, and HTTP hardening headers were minimal. | Medium | Fixed | Added active-account checks (`data.active === false`) in Firestore lookups, strict `isValidEntityId` path/body validation (`400`), disabled `x-powered-by`, and added `X-Content-Type-Options`, `Referrer-Policy`, `X-DNS-Prefetch-Control`, and `Permissions-Policy`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts` | Gemini and Resend keys remain strictly server-side via `process.env`; no sensitive secrets are exposed to browser code. |
| Server Authentication & RBAC | `server.ts` | Protected `/api/*` endpoints verify Firebase ID tokens via Bearer headers, block role escalation to `admin`, and enforce per-user AI rate limits (`30` calls/hour). |
| Cloud Firestore Multi-Tenant Rules | `firestore.rules` | Enforces signed-in checks, password-field prohibition (`!('password' in request.resource.data)`), LGPD consent on student registration, strict `companyId` isolation, and a global default-deny fallback. |
| Client Rendering & URLs | `src/components/tabs/VbSportPayTab.tsx`, `src/components/tabs/treino/ExerciseCatalogView.tsx` | All React text renders safely through JSX bindings, and external links are restricted to `http:` and `https:` schemes. |
| Automated Security Verification | `tests/rules.test.ts`, `tests/serverSecurity.test.ts` | Vitest security test suites verify Firestore Rules structural protections, HTTP security headers, malformed ID rejection, cross-tenant blocks, and AI quota enforcement. |

## PoC Verification

### 1. Cross-Tenant Access & Unscoped Settings Listing Blocked in Firestore Rules

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Tenant Data Access & Overbroad Settings Read |
| Impact | High |
| Affected File | `firestore.rules:480-950`, `src/App.tsx:1359` |
| Test Scenario | A signed-in staff user from `company-A` attempts to list `system_settings` or read/update a `workout`, `comanda`, or `lesson_plan` belonging to `company-B`. |

#### How It Was Fixed
Changed `App.tsx` to subscribe only to `doc(db, 'system_settings', 'general')` so collection-wide `list` on `system_settings` is restricted strictly to the Master Administrator (`isSystemAdmin()`), and replaced broad `allow read, write` rules with granular `get, list, create, update, delete` checks enforcing `matchesOptionalTenant(existing())` and `matchesOptionalTenant(incoming())`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | A user from `company-A` issues a collection query against `system_settings` or a document read for `workouts/{id}` owned by `company-B`. | Request enters Cloud Firestore security evaluation |
| 2 | `firestore.rules` evaluates `allow list: if isSystemAdmin()` on `system_settings` and `matchesOptionalTenant(existing())` on `workouts`. | `isSystemAdmin()` returns `false`; `existing().companyId != userCompanyId()` evaluates to `false` |
| 3 | Firestore rejects the read/write before returning any data. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Tenant-scoped data and private configuration documents are isolated per company at the database rule layer.

---

### 2. Unsafe `javascript:` URL Rejected in Payment Links & Exercise Videos

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic Link Scheme |
| Impact | Medium |
| Affected File | `src/components/tabs/VbSportPayTab.tsx:219-240`, `src/components/tabs/treino/ExerciseCatalogView.tsx:145-165` |
| Test Scenario | A user enters `javascript:alert(document.domain)` as a payment link or exercise video URL. |

#### How It Was Fixed
Added `sanitizeExternalHttpUrl` and `sanitizeOptionalVideoUrl` using the standard `URL` parser to permit only `http:` and `https:` protocols before saving or assigning `href`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Input `javascript:alert(document.domain)` is submitted in payment link creation or rendered in the table. | Enters `sanitizeExternalHttpUrl(rawUrl)` |
| 2 | `new URL(trimmed)` parses `parsed.protocol` as `'javascript:'`, which fails `parsed.protocol === 'http:' \|\| parsed.protocol === 'https:'`. | Function returns `''` (invalid/blocked) |
| 3 | Creation throws a friendly validation error and no clickable `javascript:` anchor is rendered. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Only `http:` and `https:` URLs can be stored or rendered in external links.

---

### 3. Malformed Entity IDs & Cross-Tenant Staff Escalation Blocked in Server API

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Identifier & Privilege Escalation Guard |
| Impact | High |
| Affected File | `server.ts:75-79, 281-286, 478, 580-660` |
| Test Scenario | A request submits `companyId: "../hack"` or a manager attempts `role: "admin"` / cross-tenant `companyId` in `POST /api/team/users`. |

#### How It Was Fixed
Added strict alphanumeric/hyphen/underscore format validation (`isValidEntityId`) on all enterprise and staff identifiers, plus active-account and caller-tenant enforcement on staff creation routes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/team/users` receives `companyId: "../hack"` or `role: "admin"` from a `gerente` token. | Enters route handler after `verifyBearerToken` |
| 2 | `isValidEntityId(requestedCompanyId)` rejects `../hack` with HTTP `400`; non-master `requestedRole === 'admin'` or mismatched `companyId` triggers HTTP `403`. | Guard returns early before any Admin SDK write |
| 3 | Automated test in `tests/serverSecurity.test.ts` confirms HTTP `400` and `403` responses plus safe response headers. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Malformed identifiers and unauthorized cross-tenant or role-escalation attempts are blocked server-side.
