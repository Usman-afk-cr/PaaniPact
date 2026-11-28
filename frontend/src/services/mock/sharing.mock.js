import { db } from '../../mocks/store';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { actorOf, notify, requireUser } from '../../mocks/session';
import { formatDate, formatTimeRange, hoursBetween, todayIso } from '../../utils/format';
import { litresFor } from '../../utils/geo';
import { assertContiguous, slotIndex, withState } from './slotState';
import { simulateFairTurn } from './simulations/fairTurn';

/**
 * MOCK water-sharing service.
 * Pending approval (farmer creates) → Open (owner approves; others join) → Allocated (FairTurn)
 * → Completed (owner records usage) → FairCost report (cost service). Or Declined / Cancelled.
 */

const byDate = (a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime);
const when = (s) => `${formatDate(s.date)}, ${formatTimeRange(s.startTime, s.endTime)}`;
const others = (session, exceptId) => [session.ownerId, ...session.participants.map((p) => p.farmerId)].filter((id) => id !== exceptId);

function participantFor(farmer, { requestedHours, cropProfileId, areaAcres }) {
  const profile = cropProfileId ? db.cropProfiles.find((p) => p.id === cropProfileId && p.farmerId === farmer.id) : null;
  return {
    farmerId: farmer.id,
    name: farmer.name,
    phone: farmer.phone,
    requestedHours: Number(requestedHours),
    cropProfileId: profile?.id ?? null,
    cropType: profile?.cropType ?? '',
    growthStage: profile?.growthStage ?? '',
    areaAcres: Number(areaAcres) || profile?.fieldAreaAcres || null,
    joinedAt: new Date().toISOString(),
  };
}

function decorate(session, viewerId) {
  return {
    ...session,
    requestedHoursTotal: session.participants.reduce((s, p) => s + p.requestedHours, 0),
    isParticipant: session.participants.some((p) => p.farmerId === viewerId),
    isCreator: session.createdBy.id === viewerId,
    isFull: session.participants.length >= session.maxParticipants,
  };
}

export const listSessions = () =>
  simulateRequest(() => {
    const user = requireUser();
    const today = todayIso();
    const list =
      user.role === 'owner'
        ? db.sessions.filter((s) => s.ownerId === user.id)
        : db.sessions.filter((s) => s.participants.some((p) => p.farmerId === user.id) || s.createdBy.id === user.id || (s.status === 'Open' && s.date >= today));
    return list.map((s) => decorate(s, user.id)).sort(byDate);
  });

export const getSession = (id) =>
  simulateRequest(() => {
    const user = requireUser();
    const session = db.sessions.getById(id);
    const visible = session.ownerId === user.id || session.participants.some((p) => p.farmerId === user.id) || session.createdBy.id === user.id || session.status === 'Open';
    if (!visible) throw mockError('Session not found.', 404);
    return {
      ...decorate(session, user.id),
      allocation: session.allocationId ? db.allocations.find((a) => a.id === session.allocationId) ?? null : null,
      usage: db.usage.filter((u) => u.source === 'session' && u.refId === id),
      costReport: session.costReportId ? db.costReports.find((r) => r.id === session.costReportId) ?? null : null,
      tubewell: db.tubewells.find((t) => t.id === session.tubewellId) ?? null,
    };
  });

export const createSession = ({ tubewellId, slotIds, title, maxParticipants = 4, requestedHours, cropProfileId = null, areaAcres = null, notes = '' }) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    const tubewell = db.tubewells.getById(tubewellId);
    if (!tubewell.isListed || tubewell.status !== 'Available') throw mockError('This tubewell is not available for sharing right now.', 409);
    const index = slotIndex();
    const slots = assertContiguous((slotIds ?? []).map((id) => withState(db.slots.getById(id), index, farmer.id)), mockError);
    if (slots.some((s) => s.state !== 'open')) throw mockError('Sharing sessions need completely free slots (no bookings or pending requests).', 409);
    const startTime = slots[0].startTime;
    const endTime = slots[slots.length - 1].endTime;
    const totalHours = hoursBetween(startTime, endTime);
    if (!(Number(requestedHours) > 0) || Number(requestedHours) > totalHours) throw mockError(`Your hours must be between 0.25 and ${totalHours}.`);

    const session = db.sessions.create({
      id: nextSequentialId(db.sessions.all(), 'WS-', 3),
      tubewellId,
      tubewellName: tubewell.name,
      ownerId: tubewell.ownerId,
      ownerName: tubewell.ownerName,
      createdBy: actorOf(farmer),
      title: title.trim(),
      date: slots[0].date,
      startTime,
      endTime,
      slotIds: slots.map((s) => s.id),
      totalHours,
      pricePerHour: tubewell.pricePerHour,
      maxParticipants: Number(maxParticipants),
      status: 'Pending approval',
      participants: [participantFor(farmer, { requestedHours, cropProfileId, areaAcres })],
      allocationId: null,
      costComponents: [],
      costReportId: null,
      notes: notes.trim(),
    });
    notify(tubewell.ownerId, { type: 'warning', title: 'Sharing session awaiting approval', message: `${farmer.name} created "${session.title}" (${when(session)}) at ${tubewell.name}.`, link: '/owner/sharing' });
    return session;
  });

function ownerSession(id) {
  const owner = requireUser('owner');
  const session = db.sessions.getById(id);
  if (session.ownerId !== owner.id) throw mockError('You can only manage sessions at your own tubewells.', 403);
  return { owner, session };
}

export const approveSession = (id) =>
  simulateRequest(() => {
    const { session } = ownerSession(id);
    if (session.status !== 'Pending approval') throw mockError('Only sessions awaiting approval can be approved.', 409);
    const updated = db.sessions.update(id, { status: 'Open' });
    session.participants.forEach((p) => notify(p.farmerId, { type: 'success', title: 'Sharing session approved', message: `"${session.title}" is open for other farmers to join.`, link: `/farmer/sharing/${id}` }));
    return updated;
  });

export const declineSession = (id, { note = '' } = {}) =>
  simulateRequest(() => {
    const { session } = ownerSession(id);
    if (session.status !== 'Pending approval') throw mockError('Only sessions awaiting approval can be declined.', 409);
    const updated = db.sessions.update(id, { status: 'Declined', ownerNote: note.trim() });
    session.participants.forEach((p) => notify(p.farmerId, { type: 'error', title: 'Sharing session declined', message: `"${session.title}" was declined.${note ? ` Note: ${note}` : ''}`, link: `/farmer/sharing/${id}` }));
    return updated;
  });

export const joinSession = (id, { requestedHours, cropProfileId = null, areaAcres = null }) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    const session = db.sessions.getById(id);
    if (session.status !== 'Open') throw mockError('This session is not open for joining.', 409);
    if (session.participants.some((p) => p.farmerId === farmer.id)) throw mockError('You have already joined this session.', 409);
    if (session.participants.length >= session.maxParticipants) throw mockError('This session is full.', 409);
    if (!(Number(requestedHours) > 0) || Number(requestedHours) > session.totalHours) throw mockError(`Requested hours must be between 0.25 and ${session.totalHours}.`);
    const updated = db.sessions.update(id, { participants: [...session.participants, participantFor(farmer, { requestedHours, cropProfileId, areaAcres })] });
    others(session, farmer.id).forEach((uid) => notify(uid, { title: 'Farmer joined sharing session', message: `${farmer.name} joined "${session.title}" (${requestedHours} h).`, link: uid === session.ownerId ? '/owner/sharing' : `/farmer/sharing/${id}` }));
    return updated;
  });

export const leaveSession = (id) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    const session = db.sessions.getById(id);
    if (session.createdBy.id === farmer.id) throw mockError('You created this session – cancel it instead of leaving.', 409);
    if (session.status !== 'Open') throw mockError('You can only leave an open session.', 409);
    if (!session.participants.some((p) => p.farmerId === farmer.id)) throw mockError('You are not part of this session.', 409);
    return db.sessions.update(id, { participants: session.participants.filter((p) => p.farmerId !== farmer.id) });
  });

export const cancelSession = (id) =>
  simulateRequest(() => {
    const user = requireUser();
    const session = db.sessions.getById(id);
    if (session.createdBy.id !== user.id && session.ownerId !== user.id) throw mockError('Only the creator or the tubewell owner can cancel this session.', 403);
    if (!['Pending approval', 'Open', 'Allocated'].includes(session.status)) throw mockError(`A ${session.status.toLowerCase()} session cannot be cancelled.`, 409);
    const updated = db.sessions.update(id, { status: 'Cancelled' });
    others(session, user.id).forEach((uid) => notify(uid, { type: 'warning', title: 'Sharing session cancelled', message: `"${session.title}" (${when(session)}) was cancelled.`, link: uid === session.ownerId ? '/owner/sharing' : `/farmer/sharing/${id}` }));
    return updated;
  });

/** Runs the FairTurn DEMO ALLOCATION and stores it on the session. */
export const runFairTurn = (id) =>
  simulateRequest(() => {
    const user = requireUser();
    const session = db.sessions.getById(id);
    if (session.ownerId !== user.id && session.createdBy.id !== user.id) throw mockError('Only the owner or the session creator can run FairTurn.', 403);
    if (!['Open', 'Allocated'].includes(session.status)) throw mockError('FairTurn can only run for open sessions.', 409);
    if (!session.participants.length) throw mockError('No participants to allocate.');
    const participants = session.participants.map((p) => ({
      ...p,
      lastIrrigationDate: p.cropProfileId ? db.cropProfiles.find((c) => c.id === p.cropProfileId)?.lastIrrigationDate ?? null : null,
    }));
    const result = simulateFairTurn({ startTime: session.startTime, totalHours: session.totalHours, participants });
    if (session.allocationId && db.allocations.find((a) => a.id === session.allocationId)) db.allocations.remove(session.allocationId);
    const allocation = db.allocations.create({ ...result, id: nextSequentialId(db.allocations.all(), 'ALC-', 3), sessionId: id, generatedAt: new Date().toISOString(), generatedBy: actorOf(user) });
    db.sessions.update(id, { status: 'Allocated', allocationId: allocation.id });
    others(session, user.id).forEach((uid) => {
      const mine = allocation.entries.find((e) => e.farmerId === uid);
      notify(uid, { type: 'success', title: 'FairTurn schedule ready (demo)', message: mine ? `"${session.title}": your turn is ${formatTimeRange(mine.startTime, mine.endTime)} (${mine.allocatedHours} h).` : `"${session.title}" has a FairTurn schedule.`, link: uid === session.ownerId ? '/owner/sharing' : `/farmer/sharing/${id}` });
    });
    return allocation;
  });

/** Owner records the hours each participant actually used → session Completed. */
export const recordSessionUsage = (id, { entries }) =>
  simulateRequest(() => {
    const { owner, session } = ownerSession(id);
    if (!['Open', 'Allocated'].includes(session.status)) throw mockError('Usage can only be recorded for open or allocated sessions.', 409);
    const valid = (entries ?? []).filter((e) => Number(e.hours) > 0);
    if (!valid.length) throw mockError('Enter hours for at least one participant.');
    const total = valid.reduce((s, e) => s + Number(e.hours), 0);
    if (total > session.totalHours + 0.01) throw mockError(`Total hours (${total}) exceed the session window (${session.totalHours} h).`);
    const tubewell = db.tubewells.find((t) => t.id === session.tubewellId);
    valid.forEach((e) => {
      const p = session.participants.find((x) => x.farmerId === e.farmerId);
      db.usage.create({
        id: nextSequentialId(db.usage.all(), 'WU-', 3),
        source: 'session',
        refId: id,
        tubewellId: session.tubewellId,
        tubewellName: session.tubewellName,
        ownerId: session.ownerId,
        farmerId: e.farmerId,
        farmerName: p?.name ?? '',
        date: session.date,
        hours: Number(e.hours),
        litres: litresFor(Number(e.hours), tubewell?.flowRateCusec ?? 1),
        confirmed: true,
        recordedBy: actorOf(owner),
        note: e.note ?? '',
      });
      notify(e.farmerId, { title: 'Water usage recorded', message: `"${session.title}": ${e.hours} h recorded.`, link: '/farmer/usage' });
    });
    return db.sessions.update(id, { status: 'Completed' });
  });
