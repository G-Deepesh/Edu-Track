import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import ERPApp from '@/components/erp-app'
import { getAcademicWorkspace } from '@/app/actions/erp'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpMemberships } from '@/lib/db/erp-schema'

const previewWorkspace = { role: 'hod', classes: [], timetable: [], teachingAssignments: [], announcements: [], notes: [] }

export default async function HomePage({ searchParams }: { searchParams: Promise<{ section?: string | string[]; profile?: string | string[] }> }) {
  const params = await searchParams
  const initialSection = params.section === 'attendance' ? 'Attendance' : 'Overview'
  const initialProfile = params.profile === 'faculty' ? 'hospital' as const : undefined
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return <ERPApp initialRole="hod" userName="Department Admin" workspace={previewWorkspace} previewMode authenticated={false} initialProfile={initialProfile} initialSection={initialSection} />
  }

  let [membership] = await db.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
  if (!membership) {
    await db.insert(erpMemberships).values({ userId: session.user.id, role: 'student' }).onConflictDoNothing()
    ;[membership] = await db.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
  }

  if (!membership || membership.status !== 'active') return <ERPApp initialRole="hod" userName={session.user.name} workspace={previewWorkspace} previewMode authenticated initialProfile={initialProfile} initialSection={initialSection} />

  const workspace = await getAcademicWorkspace()
  return <ERPApp initialRole={membership.role} userName={session.user.name} workspace={workspace} previewMode={false} authenticated initialSection={initialSection} initialProfile={initialProfile} />
}
