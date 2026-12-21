const TOKEN_STORAGE_KEY = 'seat_sprint_booking_tokens_v1';

export type BookingTokenMap = Record<string, string>;

/**
 * Generates a cryptographically secure 32-byte random access token (64 hex chars).
 * Only the SHA-256 hash is sent to and stored in Supabase.
 */
export function generateBookingAccessToken(): string | null {
  try {
    if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
      return null;
    }
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return null;
  }
}

/**
 * Computes lowercase SHA-256 hex digest using the browser Web Crypto API.
 */
export async function hashBookingAccessToken(rawToken: string): Promise<string> {
  const normalized = rawToken.trim();
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Secure hashing is unavailable in this browser context.');
  }
  const data = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function tryHashBookingAccessToken(rawToken: string | null): Promise<string | undefined> {
  if (!rawToken) return undefined;
  try {
    return await hashBookingAccessToken(rawToken);
  } catch {
    return undefined;
  }
}

export function isValidRawTokenFormat(rawToken: string): boolean {
  const trimmed = rawToken.trim();
  return /^[0-9a-f]{32,128}$/i.test(trimmed);
}

export function readStoredBookingTokens(): BookingTokenMap {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as BookingTokenMap;
  } catch {
    return {};
  }
}

export function saveStoredBookingToken(bookingId: string, rawToken: string): void {
  if (!bookingId || !rawToken) return;
  try {
    const map = readStoredBookingTokens();
    map[bookingId] = rawToken.trim();
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function removeStoredBookingToken(bookingId: string): void {
  if (!bookingId) return;
  try {
    const map = readStoredBookingTokens();
    if (!(bookingId in map)) return;
    delete map[bookingId];
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Builds the student's private confirmation link that can open their booking on any device.
 */
export function buildPrivateBookingLink(bookingId: string, rawToken: string): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://seatsprint.in';
  const params = new URLSearchParams({
    booking: bookingId,
    token: rawToken,
  });
  return `${origin}/?${params.toString()}`;
}

/**
 * Extracts a private booking link from a pasted URL or raw Booking ID + token.
 */
export function parseBookingLinkParams(search: string): {
  bookingId: string;
  token: string;
} | null {
  try {
    const params = new URLSearchParams(search);
    const bookingId = params.get('booking')?.trim() ?? '';
    const token = params.get('token')?.trim() ?? '';
    if (!bookingId || !token) return null;
    return { bookingId, token };
  } catch {
    return null;
  }
}
