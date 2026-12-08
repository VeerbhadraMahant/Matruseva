/** A failed insert might have committed before its response was lost. Never remove a referenced object. */
export type InsertRecovery = { kind: "recovered"; id: string } | { kind: "removed" } | { kind: "queued"; queued: boolean };
export async function recoverDocumentInsert(deps: {
  find: () => Promise<{ id: string } | null>;
  remove: () => Promise<void>;
  enqueue: () => Promise<void>;
}): Promise<InsertRecovery> {
  try {
    const found = await deps.find();
    if (found) return { kind: "recovered", id: found.id };
    await deps.remove();
    return { kind: "removed" };
  } catch {
    try { await deps.enqueue(); return { kind: "queued", queued: true }; }
    catch { return { kind: "queued", queued: false }; }
  }
}
