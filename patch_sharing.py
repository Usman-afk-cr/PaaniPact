from pathlib import Path
import shutil

paths = {
    "api": Path("frontend/src/services/api/sharing.api.js"),
    "format": Path("frontend/src/utils/format.js"),
    "card": Path("frontend/src/components/domain/SessionCard.jsx"),
    "details": Path("frontend/src/pages/shared/SessionDetailsPage.jsx"),
}
d = {k: p.read_text(encoding="utf-8") for k, p in paths.items()}

def rep(key, old, new, label):
    n = d[key].count(old)
    if n != 1:
        raise RuntimeError(f"{label}: expected 1 match, got {n}. No files changed.")
    d[key] = d[key].replace(old, new, 1)

rep("api",
"  turnOrder: pick(p, 'TurnOrder', 'turn_order'),\n",
"  turnOrder: pick(p, 'TurnOrder', 'turn_order'),\n  order: number(pick(p, 'TurnOrder', 'turn_order'), 0),\n  reasons: Array.isArray(p.reasons) ? p.reasons : [],\n",
"participant turn order")

old_alloc = """const mapAllocation = (result = {}) => {
  const participants = (result.participants ?? []).map(mapParticipant);

  return {
    ...result,
    entries: participants,
    participants,
    totalAvailableHours: number(result.available_slot_minutes) / 60,
    totalRequestedHours: participants.reduce(
      (sum, p) => sum + p.requestedHours,
      0
    ),
    totalAllocatedHours: number(result.total_allocated_minutes) / 60,
    unusedHours: number(result.unused_minutes) / 60,
    method: result.allocation_method || '',
    costMethod: result.cost_method || {},
  };
};"""
new_alloc = """const mapAllocation = (result = {}, session = {}) => {
  const participants = (result.participants ?? [])
    .map(mapParticipant)
    .sort((a, b) => (a.turnOrder || 0) - (b.turnOrder || 0));

  let cursor = session.startTime ? new Date(session.startTime) : null;
  const entries = participants.map((p, index) => {
    const start = cursor && !Number.isNaN(cursor.getTime()) ? new Date(cursor) : null;
    const end = start ? new Date(start.getTime() + p.allocatedMinutes * 60000) : null;
    if (end) cursor = end;
    return {
      ...p,
      order: p.turnOrder || index + 1,
      startTime: start ? start.toISOString() : null,
      endTime: end ? end.toISOString() : null,
      reasons: p.reasons ?? [],
    };
  });

  return {
    ...result,
    entries,
    participants: entries,
    totalAvailableHours: number(result.available_slot_minutes) / 60,
    totalRequestedHours: entries.reduce((sum, p) => sum + p.requestedHours, 0),
    totalAllocatedHours: number(result.total_allocated_minutes) / 60,
    unusedHours: number(result.unused_minutes) / 60,
    method: result.allocation_method || '',
    costMethod: result.cost_method || {},
  };
};"""
rep("api", old_alloc, new_alloc, "allocation mapper")
rep("api",
"      allocation = mapAllocation(allocationResult);",
"      allocation = mapAllocation(allocationResult, session);",
"allocation session timeline")

old_time = """export function formatTime(value) {
  if (!value) return '—';
  const [h, m] = value.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}"""
new_time = """export function formatTime(value) {
  if (!value) return '—';

  let h;
  let m;
  const timeOnly = String(value).match(/^(\\d{1,2}):(\\d{2})(?::\\d{2}(?:\\.\\d+)?)?$/);

  if (timeOnly) {
    h = Number(timeOnly[1]);
    m = Number(timeOnly[2]);
  } else {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    h = date.getHours();
    m = date.getMinutes();
  }

  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}"""
rep("format", old_time, new_time, "time formatter")

rep("card",
"  const requestedPct = Math.min(100, ((s.requestedHoursTotal ?? 0) / s.totalHours) * 100);",
"  const requestedPct = s.totalHours > 0 ? Math.min(100, ((s.requestedHoursTotal ?? 0) / s.totalHours) * 100) : 0;\n  const participantCount = s.participantCount ?? s.participants?.length ?? 0;",
"card percentage")
rep("card",
"{s.participants.length}/{s.maxParticipants} farmers",
"{participantCount}/{s.maxParticipants} farmers",
"card participant count")

rep("details",
'description="Hours each farmer actually used. This completes the session."',
'description="Enter actual irrigation minutes for each farmer. Water volume in m³ is optional. Saving completes the session."',
"usage description")

old_submit = """<Button icon={ClipboardCheck} loading={busy} onClick={() => run(() => sharingService.recordSessionUsage(id, { entries: form.entries.map((e) => ({ farmerId: e.farmerId, hours: Number(e.hours) })) }), 'Usage recorded – session completed.')}>"""
new_submit = """<Button icon={ClipboardCheck} loading={busy} onClick={() => run(() => sharingService.recordSessionUsage(id, { entries: form.entries.map((e) => ({ farmerId: e.farmerId, actualMinutes: Number(e.actualMinutes), actualWaterM3: e.actualWaterM3 })) }), 'Usage recorded – session completed.')}>"""
rep("details", "hours: Number(e.hours)", "actualMinutes: Number(e.actualMinutes), actualWaterM3: e.actualWaterM3", "usage submit")

old_fields = """                  {(form.entries ?? []).map((e, i) => (
                    <FormField key={e.farmerId} label={e.name}>
                      {(p) => <input {...p} className="input" type="number" min="0" step="0.25" value={e.hours} onChange={(ev) => setForm((f) => ({ ...f, entries: f.entries.map((x, j) => (j === i ? { ...x, hours: ev.target.value } : x)) }))} />}
                    </FormField>
                  ))}
                  <p className="text-xs muted">
                    Total: {formatHours((form.entries ?? []).reduce((sum, e) => sum + (Number(e.hours) || 0), 0))} of {formatHours(s.totalHours)}
                  </p>"""
new_fields = """                  {(form.entries ?? []).map((e, i) => (
                    <div key={e.farmerId} className="stack">
                      <FormField label={`${e.name} — actual minutes (max ${e.allocatedMinutes})`} required>
                        {(p) => <input {...p} className="input" type="number" min="0.01" max={e.allocatedMinutes} step="1" value={e.actualMinutes} onChange={(ev) => setForm((f) => ({ ...f, entries: f.entries.map((x, j) => (j === i ? { ...x, actualMinutes: ev.target.value } : x)) }))} />}
                      </FormField>
                      <FormField label="Actual water used (m³) — optional">
                        {(p) => <input {...p} className="input" type="number" min="0" step="0.001" value={e.actualWaterM3} onChange={(ev) => setForm((f) => ({ ...f, entries: f.entries.map((x, j) => (j === i ? { ...x, actualWaterM3: ev.target.value } : x)) }))} />}
                      </FormField>
                    </div>
                  ))}
                  <p className="text-xs muted">
                    Total actual time: {formatHours((form.entries ?? []).reduce((sum, e) => sum + (Number(e.actualMinutes) || 0), 0) / 60)} of {formatHours(s.totalHours)}
                  </p>"""
rep("details", old_fields, new_fields, "usage input fields")

for key, path in paths.items():
    shutil.copy2(path, path.with_suffix(path.suffix + ".bak_sharingfix"))
for key, path in paths.items():
    path.write_text(d[key], encoding="utf-8")
    print("PATCHED:", path)

print("All patches applied. Backups: .bak_sharingfix")

