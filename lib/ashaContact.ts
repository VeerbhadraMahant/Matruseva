/** Missing contact data is not a placeholder person's identity. */
export function ashaContactLabel(name?: string | null, phone?: string | null, none = 'Not assigned'): string {
  const n = name?.trim(); const p = phone?.trim();
  return [n, p].filter(Boolean).join(' · ') || none;
}
