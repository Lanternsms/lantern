import { randomUUID } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

export type PersonNoKind = 'student' | 'staff'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PERSON_NO_REGEX = /^(ADM|STF)\/([0-9]{4})\/([0-9A-F]{4,6})\/([0-9]{2})$/

export function normalizeUuid(raw: unknown): string {
  const value = typeof raw === 'string' ? raw.trim() : ''
  return UUID_REGEX.test(value) ? value : randomUUID()
}

export function extractYearFromIsoDate(dateValue: string | null | undefined): number | null {
  if (!dateValue) return null
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(dateValue.trim())
  return match ? Number(match[1]) : null
}

export function isValidPersonNoForUuid(
  personNo: string,
  kind: PersonNoKind,
  uuid: string,
  expectedYear?: number | null
): boolean {
  const match = PERSON_NO_REGEX.exec(personNo.trim())
  if (!match) return false

  const [, prefix, yearStr, uuidChunk] = match
  const expectedPrefix = kind === 'student' ? 'ADM' : 'STF'
  if (prefix !== expectedPrefix) return false
  if (expectedYear != null && yearStr !== String(expectedYear)) return false

  const cleanUuid = uuid.replace(/-/g, '').toUpperCase()
  return cleanUuid.startsWith(uuidChunk)
}

export async function previewPersonNo(
  supabase: SupabaseClient<Database>,
  kind: PersonNoKind,
  id: string,
  year?: number | null
): Promise<string | null> {
  const { data, error } = await supabase.rpc('preview_person_no', {
    p_kind: kind,
    p_id: id,
    ...(year != null ? { p_year: year } : {}),
  })
  if (error || !data) return null
  return data
}

export function isPersonNoUniqueViolation(
  error: { code?: string; message?: string; details?: string } | null
): boolean {
  if (!error || error.code !== '23505') return false
  const text = `${error.message ?? ''} ${error.details ?? ''}`
  return !/profile_id/i.test(text)
}
