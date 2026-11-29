import ERPApp from '@/components/erp-app'

const demoWorkspace = {
  role: 'student',
  classes: [],
  timetable: [],
  announcements: [],
  notes: [],
}

export default function HomePage() {
  return <ERPApp initialRole="student" userName="Alex Morgan" workspace={demoWorkspace} />
}
