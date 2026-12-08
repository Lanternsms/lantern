/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useRef, useState } from 'react'
import { createStaff, previewStaffNumber } from '@/app/dashboard/staff/actions'
import { CustomFieldInputs } from '@/components/custom-fields'
import StaffRolesField, { type RoleItem } from '../staff-roles-field'

type Department = {
  id: string
  name: string
}

type CustomFieldDef = {
  id: string
  field_key: string
  label: string
  field_type: string
  options: string[] | null
  is_required: boolean
}

export function NewStaffForm({
  initialStaffId,
  initialStaffNo,
  departments,
  customFields,
  roles,
}: {
  initialStaffId: string
  initialStaffNo: string
  departments: Department[]
  customFields: CustomFieldDef[]
  roles: RoleItem[]
}) {
  const [staffNo, setStaffNo] = useState(initialStaffNo)
  const [updatingNo, setUpdatingNo] = useState(false)
  const requestSeqRef = useRef(0)

  async function handleEmploymentDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawDate = e.target.value.trim()
    const match = /^(\d{4})-\d{2}-\d{2}$/.exec(rawDate)
    const targetYear = match ? Number(match[1]) : new Date().getFullYear()

    const seq = ++requestSeqRef.current
    setUpdatingNo(true)
    try {
      const nextNo = await previewStaffNumber(initialStaffId, targetYear)
      if (seq === requestSeqRef.current && nextNo) {
        setStaffNo(nextNo)
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setUpdatingNo(false)
      }
    }
  }

  return (
    <form action={createStaff} className="space-y-5">
      <input type="hidden" name="id" value={initialStaffId} />

      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">First Name *</label>
            <input name="first_name" required className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">Last Name *</label>
            <input name="last_name" required className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        </div>

        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Staff Number</label>
          <input
            name="staff_no"
            value={staffNo}
            readOnly
            className="w-full rounded-lg border border-border px-3 py-2 text-sm bg-surface-muted text-text-muted cursor-not-allowed focus:outline-none"
          />
          <p className="text-xs text-text-muted mt-1">
            {updatingNo ? 'Updating staff number…' : 'Generated automatically'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">Phone Number</label>
            <input name="phone" type="tel" className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">Email Address</label>
            <input name="email" type="email" className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">Department</label>
            <select name="department_id" className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
              <option value="">Select...</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-text-secondary mb-1.5">Employment Date</label>
            <input
              name="employment_date"
              type="date"
              onChange={handleEmploymentDateChange}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm text-text-secondary mb-1.5">Qualification</label>
          <input name="qualification" placeholder="e.g. B.Sc Mathematics" className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>

        {customFields.length > 0 && (
          <CustomFieldInputs definitions={customFields as any} />
        )}
      </div>

      <StaffRolesField assignableRoles={roles} />

      <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-white text-sm font-medium rounded-xl py-2.5 transition-colors">
        Add Staff
      </button>
    </form>
  )
}
