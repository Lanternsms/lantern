/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { User, Briefcase, BookOpen, Pencil, Shield } from '@/components/icons'
import { linkStaffProfile, unlinkStaffProfile, inviteStaffPortalAccess } from './actions'
import { getLinkableProfiles } from '@/lib/staff'
import StaffRolesManager, { RoleItem } from './staff-roles-manager'

export default async function StaffDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ created?: string; error?: string }>
}) {
  const { id } = await params
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const { created, error: actionError } = resolvedSearchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: staff, error }, { data: canManageRoles }] = await Promise.all([
    supabase
      .from('staff')
      .select('id, staff_no, first_name, last_name, email, phone, qualification, employment_date, status, profile_id, school_id, departments(name)')
      .eq('id', id)
      .single(),
    supabase.rpc('has_permission', { perm_code: 'users.manage_roles' }),
  ])

  if (error || !staff) notFound()

  let linkedProfile: { id: string; first_name: string; last_name: string } | null = null
  if (staff.profile_id) {
    const { data } = await supabase
      .from('profiles')
      .select('id, first_name, last_name')
      .eq('id', staff.profile_id)
      .single()
    linkedProfile = data
  }

  const linkableProfiles = staff.profile_id
    ? []
    : await getLinkableProfiles(supabase, staff.school_id)

  // Only meaningful if this staff member also has portal login access —
  // teaching assignments are tied to a profile_id, not the staff row itself
  const { data: assignments } = staff.profile_id
    ? await supabase
        .from('class_subjects')
        .select('classes(name), arms(name), subjects(name)')
        .eq('teacher_id', staff.profile_id)
    : { data: null }

  const [{ data: assignableData }, { data: userRolesData }] = await Promise.all([
    (supabase as any)
      .from('roles')
      .select('id, name, description, is_system')
      .or(`school_id.eq.${staff.school_id},and(school_id.is.null,is_system.eq.true)`)
      .order('is_system', { ascending: false })
      .order('name'),
    staff.profile_id
      ? (supabase as any)
          .from('user_roles')
          .select('role_id, roles(id, name, description, is_system)')
          .eq('user_id', staff.profile_id)
          .eq('school_id', staff.school_id)
      : Promise.resolve({ data: [] }),
  ])

  const assignableRoles: RoleItem[] = assignableData ?? []
  const currentRoles: RoleItem[] = (userRolesData ?? [])
    .map((ur: any) => ur.roles)
    .filter(Boolean)

  const initials = `${staff.first_name?.[0] ?? ''}${staff.last_name?.[0] ?? ''}`
  const isActive = staff.status === 'active'

  const portalAccessContent = (
    <div className="card p-5">
      <h3 className="text-sm font-medium text-text-primary mb-3">Portal Access</h3>

      {linkedProfile ? (
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-secondary">
            Linked to{' '}
            <span className="text-text-primary font-medium">
              {linkedProfile.first_name} {linkedProfile.last_name}
            </span>
            &apos;s login.
          </p>
          <form action={unlinkStaffProfile.bind(null, staff.id)}>
            <button
              type="submit"
              className="text-xs text-danger-text hover:text-danger-text font-medium"
            >
              Unlink
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Not linked to a login yet. This staff member won&apos;t appear in teacher/assignment dropdowns until linked.
          </p>

          {linkableProfiles.length > 0 ? (
            <form action={linkStaffProfile.bind(null, staff.id)} className="space-y-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Link an existing login
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  name="profileId"
                  required
                  className="bg-surface border border-control rounded-xl flex-1 px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a login to link…</option>
                  {linkableProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.first_name} {p.last_name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-white rounded-xl text-sm hover:bg-primary-hover font-medium transition-colors shrink-0"
                >
                  Link
                </button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-text-muted">
              No unlinked portal logins available.
            </p>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div className="flex flex-col gap-6 px-5 pb-12 pt-7 sm:px-8 sm:pt-8 max-w-2xl">
      <Link href="/dashboard/staff" className="inline-flex w-fit items-center gap-1 text-sm text-text-secondary hover:text-text-primary">← Back to staff
      </Link>

      {created === '1' && (
        <div role="status" className="rounded-xl bg-success-bg px-4 py-3 text-sm text-success-text">
          Staff member added successfully. Staff number:{' '}
          <span className="font-mono font-semibold">{staff.staff_no}</span>
        </div>
      )}

      {actionError && (
        <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger-text">
          {actionError}
        </p>
      )}

      <div className="flex items-center justify-between mt-4 mb-6">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-school-soft text-school-ink flex items-center justify-center text-sm font-medium">
            {initials}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[28px] font-semibold leading-tight text-text-primary sm:text-[32px]">{staff.first_name} {staff.last_name}</h1>
              <span className={`text-xs font-medium rounded-full px-2.5 py-0.5 ${isActive ? 'bg-success-bg text-success-text' : 'bg-raised text-[#374151]'}`}>
                {isActive ? 'Active' : staff.status}
              </span>
              {currentRoles.map((r) => (
                <span key={r.id} className="text-xs font-medium rounded-full px-2.5 py-0.5 bg-school-soft text-school-ink capitalize">
                  {r.name.replace('_', ' ')}
                </span>
              ))}
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              {staff.staff_no} · {staff.departments?.name ?? 'No department'}
            </p>
          </div>
        </div>
        <Link
          href={`/dashboard/staff/${id}/edit`}
          className="flex items-center gap-1.5 text-sm text-white bg-primary hover:bg-primary-hover rounded-xl px-4 py-2 transition-colors"
        >
          <Pencil size={14} /> Edit Staff
        </Link>
      </div>

      <div className="space-y-4">
        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-text-secondary" />
            <h3 className="text-sm font-medium text-text-primary">Contact Information</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
            <div>
              <p className="text-text-secondary text-xs mb-0.5">Phone Number</p>
              <p className={staff.phone ? 'text-text-primary' : 'text-text-muted'}>{staff.phone ?? 'Not provided'}</p>
            </div>
            <div>
              <p className="text-text-secondary text-xs mb-0.5">Email Address</p>
              <p className={staff.email ? 'text-text-primary' : 'text-text-muted'}>{staff.email ?? 'Not provided'}</p>
            </div>
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase size={16} className="text-text-secondary" />
            <h3 className="text-sm font-medium text-text-primary">Employment Information</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
            <div>
              <p className="text-text-secondary text-xs mb-0.5">Staff Number</p>
              <p className="text-text-primary font-mono">{staff.staff_no}</p>
            </div>
            <div>
              <p className="text-text-secondary text-xs mb-0.5">Department</p>
              <p className={staff.departments?.name ? 'text-text-primary' : 'text-text-muted'}>{staff.departments?.name ?? 'Not assigned'}</p>
            </div>
            <div>
              <p className="text-text-secondary text-xs mb-0.5">Qualification</p>
              <p className={staff.qualification ? 'text-text-primary' : 'text-text-muted'}>{staff.qualification ?? 'Not provided'}</p>
            </div>
            <div>
              <p className="text-text-secondary text-xs mb-0.5">Employment Date</p>
              <p className={staff.employment_date ? 'text-text-primary' : 'text-text-muted'}>{staff.employment_date ?? 'Not provided'}</p>
            </div>
          </div>
        </section>

        {portalAccessContent}

        {canManageRoles && (
          <StaffRolesManager
            staffId={staff.id}
            userId={staff.profile_id}
            currentRoles={currentRoles}
            assignableRoles={assignableRoles}
            canManageRoles={!!canManageRoles}
            currentUserId={user?.id ?? ''}
          />
        )}

        {!canManageRoles && currentRoles.length > 0 && (
          <section className="card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-text-secondary" />
              <h3 className="text-sm font-medium text-text-primary">Roles &amp; Permissions</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {currentRoles.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-school-soft text-school-ink border-school-track"
                >
                  <span className="capitalize">{r.name.replace('_', ' ')}</span>
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen size={16} className="text-text-secondary" />
            <h3 className="text-sm font-medium text-text-primary">Classes &amp; Subjects Taught</h3>
          </div>
          {!staff.profile_id ? (
            <p className="text-sm text-text-muted">
              This staff member doesn&apos;t have portal login access yet, so no teaching assignments can be attached.
            </p>
          ) : assignments && assignments.length > 0 ? (
            <div className="space-y-1">
              {assignments.map((a, i) => (
                <p key={i} className="text-sm text-text-primary">
                  {a.subjects?.name} — {a.classes?.name}{a.arms?.name ? ` ${a.arms.name}` : ''}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">Not currently assigned to teach any classes.</p>
          )}
        </section>
      </div>
    </div>
  )
}