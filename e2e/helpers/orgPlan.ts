import { expect } from '@playwright/test';
import { API_BASE, type ApiSession } from './paymentApi';

/**
 * Supervision is the class organization's paid feature (ocf-core 80594743): a
 * class follows its learners live only when its organization holds an active
 * plan with session_supervision_enabled. A spec that watches a class makes
 * sure its organization has one, and gives the organization back as it was.
 *
 * Returns the teardown: it cancels only the subscription this call created,
 * which brings back whatever the organization held before.
 */
export async function ensureOrgSupervisionPlan(admin: ApiSession, orgId: string): Promise<() => Promise<void>> {
  const headers = { Authorization: `Bearer ${admin.token}` };
  const current = await admin.api.get(`${API_BASE}/organizations/${orgId}/subscription`, { headers });
  if (current.ok() && (await current.json()).subscription_plan?.session_supervision_enabled) return async () => {};

  const plans = await (await admin.api.get(`${API_BASE}/subscription-plans`, { headers })).json();
  const supervising = (Array.isArray(plans) ? plans : plans.data || [])
    .filter((plan: { session_supervision_enabled?: boolean; is_active?: boolean }) => plan.session_supervision_enabled && plan.is_active);
  expect(supervising.length, 'a plan with supervision is seeded').toBeGreaterThan(0);

  const created = await admin.api.post(`${API_BASE}/organizations/${orgId}/subscribe`, {
    headers,
    data: { subscription_plan_id: supervising[0].id },
  });
  expect(created.ok(), await created.text()).toBeTruthy();

  return async () => {
    await admin.api.delete(`${API_BASE}/organizations/${orgId}/subscription`, { headers, data: {} }).catch(() => {});
  };
}
