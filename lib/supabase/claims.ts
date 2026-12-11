/** Longest we let a session check block a request before treating the user as signed out. */
export const CLAIMS_TIMEOUT_MS = 3_000;

type ClaimsClient = {
  auth: {
    getClaims(): Promise<{ data: { claims: { sub: string; email?: string } } | null; error: unknown }>;
  };
};

/**
 * getClaims() with a hard time bound. auth-js retries a failed token refresh
 * with exponential backoff (~25s) when Supabase is down/unreachable, which would
 * stall every request; here that becomes "signed out" after `ms`.
 * `failed` means a session cookie existed but could not be verified/refreshed.
 * `transient` (timeout or network throw) is a subset of `failed`: the cookie may
 * still be valid, so callers must not discard it.
 */
export async function getClaimsBounded(
  supabase: ClaimsClient,
  ms = CLAIMS_TIMEOUT_MS
): Promise<{ userId?: string; email?: string; failed: boolean; transient?: boolean }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), ms);
  });
  try {
    const result = await Promise.race([supabase.auth.getClaims(), timeout]);
    if (result === "timeout") return { failed: true, transient: true };
    const claims = result.data?.claims;
    return {
      userId: result.error ? undefined : claims?.sub,
      email: result.error ? undefined : claims?.email,
      failed: !!result.error,
    };
  } catch {
    return { failed: true, transient: true };
  } finally {
    clearTimeout(timer);
  }
}

/** Supabase auth cookie incl. chunked variants (sb-<ref>-auth-token, .0, .1, ...). */
export function isSupabaseAuthCookie(name: string): boolean {
  return name.startsWith("sb-") && name.includes("-auth-token");
}
