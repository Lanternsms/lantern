/* eslint-disable @typescript-eslint/no-explicit-any */
import { randomUUID } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { previewPersonNo } from '@/lib/person-no'
import Link from 'next/link'
import { NewStaffForm } from './new-staff-form'

export default async function NewStaffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = user
    ? await supabase.from('profiles').select('school_id').eq('id', user.id).single()
    : { data: null }

  const staffId = randomUUID()
  const currentYear = new Date().getFullYear()

  const [{ data: departments }, { data: customFields }, { data: roles }, previewStaffNo] = await Promise.all([
    supabase.from('departments').select('id, name').order('name'),
    supabase
      .from('custom_field_definitions')
      .select('id, field_key, label, field_type, options, is_required')
      .eq('entity_type', 'staff')
      .order('sort_order'),
    profile?.school_id
      ? (supabase as any)
          .from('roles')
          .select('id, name, description, is_system')
          .or(`school_id.eq.${profile.school_id},and(school_id.is.null,is_system.eq.true)`)
          .order('is_system', { ascending: false })
          .order('name')
      : Promise.resolve({ data: [] }),
    previewPersonNo(supabase, 'staff', staffId, currentYear),
  ])

  return (
    <div className="flex flex-col gap-6 px-5 pb-12 pt-7 sm:px-8 sm:pt-8 max-w-2xl">
      <p className="text-sm text-text-secondary mb-1">
        <Link href="/dashboard/staff" className="hover:text-primary">Staff</Link> / Add Staff
      </p>
      <h1 className="font-display text-[28px] font-semibold leading-tight text-text-primary sm:text-[32px] mb-6">Add Staff</h1>

      {error && (
        <p className="text-sm text-danger-text bg-danger-bg border border-danger-bg rounded-lg px-3 py-2 mb-4">{error}</p>
      )}

      <NewStaffForm
        initialStaffId={staffId}
        initialStaffNo={previewStaffNo ?? ''}
        departments={departments ?? []}
        customFields={(customFields as any) ?? []}
        roles={roles ?? []}
      />
    </div>
  )
}
