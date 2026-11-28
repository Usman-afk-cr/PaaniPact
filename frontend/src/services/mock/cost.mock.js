import { db } from '../../mocks/store';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { notify, requireUser } from '../../mocks/session';
import { formatPKR } from '../../utils/format';
import { calculateFairCost } from './simulations/fairCost';

/** MOCK FairCost service – generates DEMO DATA cost-split reports for completed sessions. */

export const getCostReports = () =>
  simulateRequest(() => {
    const user = requireUser();
    const list = user.role === 'owner' ? db.costReports.filter((r) => r.ownerId === user.id) : db.costReports.filter((r) => r.lines.some((l) => l.farmerId === user.id));
    return list.sort((a, b) => String(b.generatedAt).localeCompare(String(a.generatedAt)));
  });

export const getCostReport = (id) =>
  simulateRequest(() => {
    const user = requireUser();
    const report = db.costReports.getById(id);
    if (report.ownerId !== user.id && !report.lines.some((l) => l.farmerId === user.id)) throw mockError('Report not found.', 404);
    return report;
  });

/** Calculates and stores a FairCost report from the session's recorded usage. */
export const generateCostReport = (sessionId, { components }) =>
  simulateRequest(() => {
    const owner = requireUser('owner');
    const session = db.sessions.getById(sessionId);
    if (session.ownerId !== owner.id) throw mockError('You can only generate reports for your own tubewells.', 403);
    if (session.status !== 'Completed') throw mockError('Record usage (complete the session) before generating a FairCost report.', 409);
    const cleanComponents = (components ?? []).filter((c) => c.label?.trim() && Number(c.amount) > 0);
    if (!cleanComponents.length) throw mockError('Add at least one cost item with an amount.');
    const usage = db.usage.filter((u) => u.source === 'session' && u.refId === sessionId);
    if (!usage.length) throw mockError('No usage has been recorded for this session.', 409);

    const result = calculateFairCost({ components: cleanComponents, usage });
    if (session.costReportId && db.costReports.find((r) => r.id === session.costReportId)) db.costReports.remove(session.costReportId);
    const report = db.costReports.create({
      ...result,
      id: nextSequentialId(db.costReports.all(), 'FC-', 3),
      sessionId,
      tubewellId: session.tubewellId,
      tubewellName: session.tubewellName,
      ownerId: session.ownerId,
      sessionTitle: session.title,
      date: session.date,
      generatedAt: new Date().toISOString(),
    });
    db.sessions.update(sessionId, { costReportId: report.id, costComponents: result.components });
    report.lines.forEach((line) => notify(line.farmerId, { title: 'FairCost report ready (demo)', message: `Your share for "${session.title}" is ${formatPKR(line.amount)}.`, link: '/farmer/costs' }));
    return report;
  });
