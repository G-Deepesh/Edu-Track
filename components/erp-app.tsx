'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createAcademicNote, createFacultyTimetableEntry } from '@/app/actions/erp'
import ERPLiveSummary from '@/components/erp-live-summary'
import PulseOverview from '@/components/pulse-overview'
import DashboardOverview from '@/components/dashboard-overview'
import StudentDashboardView from '@/components/student-dashboard-view'
import FacultyAttendanceWorkspace from '@/components/faculty-attendance-workspace'
import HodStudentManagement from '@/components/hod-student-management'
import HodFacultyManagement from '@/components/hod-faculty-management'
import HodClassManagement from '@/components/hod-class-management'
import HodTimetableManagement from '@/components/hod-timetable-management'
import HodAttendanceMonitoring from '@/components/hod-attendance-monitoring'
import HodShortageManagement from '@/components/hod-shortage-management'
import HodReports from '@/components/hod-reports'
import HodAcademicNotes from '@/components/hod-academic-notes'
import HodUserManagement from '@/components/hod-user-management'
import HodManualDataEntry from '@/components/hod-manual-data-entry'
import FacultyManualAttendance from '@/components/faculty-manual-attendance'
import StudentAttendanceRecords from '@/components/student-attendance-records'
import { Bar, BarChart as RechartsBarChart, CartesianGrid, Cell, Legend as RechartsLegend, Line, LineChart as RechartsLineChart, Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  ClipboardList,
  CircleHelp,
  Clock3,
  Droplets,
  Inbox,
  History,
  Hospital,
  LayoutDashboard,
  ListTodo,
  MapPin,
  Menu,
  MessageCircle,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  BellRing,
  Users,
  UserRound,
  Workflow,
  X,
} from 'lucide-react'

const pulseDashboardPages = ['Overview', 'Demand forecast', 'Donor matching']
type DashboardDestination = { profile: DashboardProfileId; label: string }

const relatedDashboardDestinations: Record<string, DashboardDestination[]> = {
  'donor:My Profile': [{ profile: 'donor', label: 'Timetable' }, { profile: 'donor', label: 'My Attendance' }],
  'donor:Timetable': [{ profile: 'donor', label: 'My Profile' }, { profile: 'donor', label: 'Attendance Reports' }, { profile: 'donor', label: 'Academic Notes' }],
  'donor:Attendance Reports': [{ profile: 'donor', label: 'My Profile' }, { profile: 'donor', label: 'My Attendance' }, { profile: 'donor', label: 'Shortage Alerts & Notifications' }],
  'donor:Shortage Alerts & Notifications': [{ profile: 'donor', label: 'Academic Notes' }, { profile: 'hospital', label: 'Attendance Records' }, { profile: 'hospital', label: 'Reports' }],
  'donor:Academic Notes': [{ profile: 'donor', label: 'Shortage Alerts & Notifications' }, { profile: 'donor', label: 'Timetable' }],
  'donor:My Attendance': [{ profile: 'donor', label: 'Attendance Reports' }, { profile: 'donor', label: 'Timetable' }],
  'hospital:My Classes': [{ profile: 'hospital', label: 'Attendance' }, { profile: 'hospital', label: 'Timetable' }, { profile: 'hospital', label: 'Reports' }],
  'hospital:Attendance': [{ profile: 'hospital', label: 'My Classes' }, { profile: 'hospital', label: 'Attendance Records' }, { profile: 'hospital', label: 'Notifications' }],
  'hospital:Attendance Records': [{ profile: 'hospital', label: 'Attendance' }, { profile: 'hospital', label: 'Reports' }, { profile: 'hospital', label: 'My Classes' }],
  'hospital:Timetable': [{ profile: 'hospital', label: 'My Classes' }, { profile: 'hospital', label: 'Notifications' }, { profile: 'hospital', label: 'Academic Notes' }],
  'hospital:Reports': [{ profile: 'hospital', label: 'Attendance Records' }, { profile: 'hospital', label: 'My Classes' }, { profile: 'hospital', label: 'Academic Notes' }],
  'hospital:Academic Notes': [{ profile: 'hospital', label: 'My Classes' }, { profile: 'hospital', label: 'Timetable' }, { profile: 'hospital', label: 'Notifications' }],
  'hospital:Notifications': [{ profile: 'hospital', label: 'Attendance' }, { profile: 'hospital', label: 'Academic Notes' }, { profile: 'hospital', label: 'Timetable' }],
  'hospital:My Profile': [{ profile: 'hospital', label: 'My Classes' }, { profile: 'hospital', label: 'Notifications' }],
  'bloodBank:My Class': [{ profile: 'bloodBank', label: 'Attendance Monitoring' }, { profile: 'bloodBank', label: 'Timetable' }, { profile: 'bloodBank', label: 'Reports' }],
  'bloodBank:Attendance Monitoring': [{ profile: 'bloodBank', label: 'My Class' }, { profile: 'bloodBank', label: 'Attendance Shortage' }, { profile: 'bloodBank', label: 'Notifications' }],
  'bloodBank:Attendance Shortage': [{ profile: 'bloodBank', label: 'Attendance Monitoring' }, { profile: 'bloodBank', label: 'Reports' }],
  'bloodBank:Reports': [{ profile: 'bloodBank', label: 'My Class' }, { profile: 'bloodBank', label: 'Attendance Shortage' }, { profile: 'bloodBank', label: 'Academic Notes' }],
  'bloodBank:Academic Notes': [{ profile: 'bloodBank', label: 'My Class' }, { profile: 'bloodBank', label: 'Reports' }, { profile: 'bloodBank', label: 'Notifications' }],
  'bloodBank:Notifications': [{ profile: 'bloodBank', label: 'Attendance Monitoring' }, { profile: 'bloodBank', label: 'Academic Notes' }, { profile: 'bloodBank', label: 'Timetable' }],
  'bloodBank:Timetable': [{ profile: 'bloodBank', label: 'My Class' }, { profile: 'bloodBank', label: 'Notifications' }, { profile: 'bloodBank', label: 'Academic Notes' }],
  'hod:Student Management': [{ profile: 'hod', label: 'Class Management' }, { profile: 'hod', label: 'Attendance Monitoring' }, { profile: 'hod', label: 'Reports' }],
  'hod:Faculty Management': [{ profile: 'hod', label: 'Class Management' }, { profile: 'hod', label: 'Timetable' }, { profile: 'hod', label: 'User Management & Settings' }],
  'hod:Class Management': [{ profile: 'hod', label: 'Timetable' }, { profile: 'hod', label: 'Student Management' }, { profile: 'hod', label: 'Faculty Management' }],
  'hod:Timetable': [{ profile: 'hod', label: 'Class Management' }, { profile: 'hod', label: 'Faculty Management' }, { profile: 'hod', label: 'Attendance Monitoring' }],
  'hod:Attendance Monitoring': [{ profile: 'hod', label: 'Shortage Management' }, { profile: 'hod', label: 'Student Management' }, { profile: 'hod', label: 'Reports' }],
  'hod:Shortage Management': [{ profile: 'hod', label: 'Attendance Monitoring' }, { profile: 'hod', label: 'Student Management' }, { profile: 'hod', label: 'Reports' }],
  'hod:Reports': [{ profile: 'hod', label: 'Attendance Monitoring' }, { profile: 'hod', label: 'Academic Notes' }, { profile: 'hod', label: 'Shortage Management' }],
  'hod:Academic Notes': [{ profile: 'hod', label: 'Reports' }, { profile: 'hod', label: 'Faculty Management' }, { profile: 'hod', label: 'Timetable' }],
  'hod:User Management & Settings': [{ profile: 'hod', label: 'Faculty Management' }, { profile: 'hod', label: 'Student Management' }, { profile: 'hod', label: 'Class Management' }],
}

const mainItems = [
  { label: 'Overview', icon: LayoutDashboard },
]
const channelItems = [
  { label: 'E-mail', icon: CircleHelp },
  { label: 'WhatsApp', icon: MessageCircle },
]

const tickets = [
  { initials: 'SL', name: 'Sofia Lawrence', subject: 'Can’t access my account', time: '2m ago', tag: 'Login issue', tone: 'coral', priority: 'High' },
  { initials: 'MR', name: 'Marcus Reed', subject: 'Question about my invoice', time: '18m ago', tag: 'Billing', tone: 'violet', priority: 'Normal' },
  { initials: 'AV', name: 'Amelia Vance', subject: 'Feature request: dark mode', time: '34m ago', tag: 'Feedback', tone: 'blue', priority: 'Low' },
  { initials: 'JP', name: 'James Park', subject: 'Order still says pending', time: '1h ago', tag: 'Order status', tone: 'amber', priority: 'Normal' },
]

const initialAnalyticsTickets = [
  { id: '#QX-1048', message: 'Can’t access my account', category: 'Authentication', department: 'Support', priority: 'High', confidence: '98%', reasoning: 'Login failure detected', status: 'Open', action: 'Assign to support' },
  { id: '#QX-1047', message: 'Question about my invoice', category: 'Billing', department: 'Finance', priority: 'Normal', confidence: '94%', reasoning: 'Invoice clarification', status: 'In progress', action: 'Review reply' },
  { id: '#QX-1046', message: 'Feature request: dark mode', category: 'Feedback', department: 'Product', priority: 'Low', confidence: '89%', reasoning: 'Product suggestion', status: 'Review', action: 'Send to product' },
  { id: '#QX-1045', message: 'Order still says pending', category: 'Order status', department: 'Operations', priority: 'Normal', confidence: '96%', reasoning: 'Fulfillment delay', status: 'Resolved', action: 'No action needed' },
  { id: '#QX-1044', message: 'Refund has not arrived yet', category: 'Refunds', department: 'Finance', priority: 'High', confidence: '92%', reasoning: 'Payment follow-up', status: 'Open', action: 'Escalate to finance' },
]
type AnalyticsTicket = (typeof initialAnalyticsTickets)[number]
type DashboardProfileId = 'donor' | 'hospital' | 'bloodBank' | 'hod'
type DashboardProfile = { name: string; occupation: string }

const initialDashboardProfiles: Record<DashboardProfileId, DashboardProfile> = {
  donor: { name: 'Alex Morgan', occupation: 'Student' },
  hospital: { name: 'Avery Patel', occupation: 'Faculty member' },
  bloodBank: { name: 'Jordan Davis', occupation: 'Class teacher' },
  hod: { name: 'Taylor Morgan', occupation: 'Head of Department' },
}


type DashboardSubfeature = { label: string; description: string }
type DashboardFeature = { label: string; icon: typeof Inbox; badge?: string; description: string; cards: { label: string; value: string; note: string }[]; children?: DashboardSubfeature[]; guidance?: DashboardSubfeature[] }

const dashboardSections: Record<DashboardProfileId, { title: string; items: DashboardFeature[] }> = {
  donor: {
    title: 'Student workspace',
    items: [
      { label: 'My Profile', icon: UserRound, description: 'Manage your personal details, contact information, and academic profile.', cards: [{ label: 'Student status', value: 'Active', note: 'Profile ready for review' }, { label: 'Program', value: 'Your program', note: 'Keep your academic details current' }, { label: 'Contact details', value: 'Your information', note: 'Keep your details current' }] },
      { label: 'Timetable', icon: CalendarDays, description: 'View your weekly class schedule and upcoming sessions.', cards: [{ label: 'Today’s classes', value: '4', note: 'Sample schedule' }, { label: 'Next class', value: 'Mathematics', note: '10:30 AM · Room 204' }, { label: 'Upcoming session', value: 'Physics lab', note: 'Tomorrow · 1:00 PM' }] },
      { label: 'Attendance Reports', icon: BarChart3, description: 'Review your overall percentage, subject-wise attendance, and monthly trends.', cards: [{ label: 'Overall attendance', value: '92%', note: 'Illustrative term average' }, { label: 'Classes attended', value: '46 of 50', note: 'Sample attendance data' }, { label: 'Below threshold', value: '1 course', note: 'Check with your instructor' }] },
      { label: 'Shortage Alerts & Notifications', icon: BellRing, description: 'Review attendance shortage warnings, timetable changes, and class notifications.', cards: [{ label: 'Attendance alerts', value: 'On', note: 'Alerts for attendance changes' }, { label: 'Schedule updates', value: 'On', note: 'Changes to your classes' }, { label: 'Unread updates', value: '2', note: 'Review recent activity' }] },
      { label: 'Academic Notes', icon: BookOpen, description: 'Keep track of course notes, reminders, and academic updates.', cards: [{ label: 'Course notes', value: '8', note: 'Across your enrolled courses' }, { label: 'Upcoming deadlines', value: '3', note: 'Review this week’s tasks' }, { label: 'Recent update', value: 'Biology', note: 'New class note posted' }] },
      { label: 'My Attendance', icon: ClipboardCheck, description: 'View your read-only attendance history by date and subject. Contact faculty if a record needs correction.', cards: [{ label: 'Today’s status', value: 'Present', note: 'Illustrative sample record' }, { label: 'This week', value: '5 of 5', note: 'Classes attended' }, { label: 'Last updated', value: 'Today', note: 'Confirm official records with your instructor' }] },
    ],
  },
  hospital: {
    title: 'Faculty workspace',
    items: [
      { label: 'My Classes', icon: BookOpen, description: 'Review your teaching assignments, enrolled sections, and upcoming classes.', cards: [{ label: 'Active classes', value: '4', note: 'Across your teaching schedule' }, { label: 'Students', value: '128', note: 'Across assigned sections' }, { label: 'Next class', value: 'Mathematics', note: 'Today · 10:30 AM · Room 204' }], guidance: [{ label: 'Class list', description: 'Browse your assigned classes and open a class to review its course details.' }, { label: 'Subject allocation', description: 'Review the subjects assigned to you and the classes connected to each subject.' }, { label: 'Student list', description: 'View student rosters for your assigned classes.' }] },
      { label: 'Attendance', icon: ClipboardCheck, description: 'Record and review attendance for your classes.', cards: [{ label: 'Classes today', value: '4', note: 'Attendance sessions scheduled' }, { label: 'Marked today', value: '3 of 4', note: 'One class still needs attendance' }, { label: 'Pending review', value: '1', note: 'Review the latest submission' }], guidance: [{ label: 'Start attendance', description: 'Start an attendance session for one of your scheduled classes.' }, { label: 'Facial recognition', description: 'Review the facial-recognition attendance option. Biometric capture requires institutional approval and clear consent.' }, { label: 'Attendance status', description: 'Check which class sessions are marked, in progress, or still pending.' }] },
      { label: 'Attendance Records', icon: CalendarDays, description: 'Review attendance records by class, date, and student.', cards: [{ label: 'Records this week', value: '18', note: 'Across active classes' }, { label: 'Average attendance', value: '92%', note: 'Illustrative weekly average' }, { label: 'Needs follow-up', value: '6 students', note: 'Review recent absences' }], guidance: [{ label: 'View records', description: 'Browse attendance entries by class, student, and date.' }, { label: 'Verify attendance', description: 'Review submitted attendance and confirm records that are ready.' }, { label: 'Correction requests', description: 'Review requests to correct a student attendance entry.' }] },
      { label: 'Timetable', icon: Clock3, description: 'View your teaching schedule and upcoming academic sessions.', cards: [{ label: 'Today’s sessions', value: '4', note: 'Sample teaching schedule' }, { label: 'Next session', value: 'Mathematics', note: '10:30 AM · Room 204' }, { label: 'Free period', value: '12:00 PM', note: 'Room 204 · Today' }], guidance: [{ label: 'Daily schedule', description: 'Review today’s teaching sessions, rooms, and class times.' }, { label: 'Weekly schedule', description: 'View your teaching commitments across the week.' }] },
      { label: 'Reports', icon: BarChart3, description: 'Explore class performance, attendance summaries, and academic reports.', cards: [{ label: 'Reports ready', value: '8', note: 'Available for review' }, { label: 'Attendance summary', value: '92%', note: 'Illustrative term average' }, { label: 'Last updated', value: 'Today', note: 'Sample academic data' }], guidance: [{ label: 'Class-wise attendance', description: 'Compare attendance rates across your assigned classes.' }, { label: 'Subject-wise report', description: 'Review attendance and academic summaries by subject.' }, { label: 'Weekly report', description: 'Review a summary of teaching activity and attendance for the week.' }] },
      { label: 'Academic Notes', icon: BookOpen, description: 'Create and review notes about courses, lessons, and academic follow-ups.', cards: [{ label: 'Course notes', value: '12', note: 'Across your classes' }, { label: 'Follow-ups', value: '3', note: 'Items to revisit this week' }, { label: 'Latest note', value: 'Mathematics', note: 'Updated today' }], guidance: [{ label: 'Add notes', description: 'Create teaching notes and academic observations for a class.' }, { label: 'Share notes', description: 'Share relevant academic notes with students or colleagues.' }, { label: 'Class remarks', description: 'Record class remarks to support follow-up and coordination.' }] },
      { label: 'Notifications', icon: Bell, description: 'Stay informed about class updates, attendance, and academic reminders.', cards: [{ label: 'Unread updates', value: '3', note: 'Review your latest notifications' }, { label: 'Class changes', value: '1', note: 'A schedule update is available' }, { label: 'Reminders', value: 'On', note: 'Academic reminders enabled' }], guidance: [{ label: 'Class updates', description: 'Review announcements and updates related to your classes.' }, { label: 'Attendance session status', description: 'Track updates about attendance sessions that need your attention.' }] },
      { label: 'My Profile', icon: UserRound, description: 'Manage your faculty profile and contact information.', cards: [{ label: 'Faculty status', value: 'Active', note: 'Profile ready for review' }, { label: 'Department', value: 'Your department', note: 'Keep your details current' }, { label: 'Contact details', value: 'Your information', note: 'Used for academic updates' }], guidance: [{ label: 'Faculty details', description: 'Review your faculty profile and contact information.' }, { label: 'Assigned subjects', description: 'See the subjects assigned to your faculty profile.' }] },
    ],
  },
  bloodBank: {
    title: 'Class teacher workspace',
    items: [
      { label: 'My Class', icon: BookOpen, description: 'Review your class roster, student details, and upcoming classroom activities.', cards: [{ label: 'Class status', value: 'Active', note: 'Your assigned class' }, { label: 'Students', value: '32', note: 'Enrolled in your class' }, { label: 'Next class', value: 'Today', note: 'Check your timetable' }], children: [{ label: 'Student list', description: 'Browse your class roster and contact details.' }, { label: 'Student profiles', description: 'Review individual student information and academic snapshots.' }, { label: 'Class details', description: 'View your class assignment, schedule, and classroom information.' }] },
      { label: 'Attendance Monitoring', icon: ClipboardCheck, badge: '3', description: 'Monitor daily attendance and follow up on student absences.', cards: [{ label: 'Present today', value: '28 of 32', note: 'Attendance snapshot' }, { label: 'Absent', value: '4 students', note: 'Review attendance records' }, { label: 'Attendance rate', value: '88%', note: 'Illustrative daily average' }], children: [{ label: 'Daily attendance', description: 'Review today’s attendance summary and student check-ins.' }, { label: 'Subject-wise attendance', description: 'Compare attendance rates across your class subjects.' }, { label: 'Absent students', description: 'See students marked absent and follow up with their families.' }] },
      { label: 'Attendance Shortage', icon: Clock3, badge: '5', description: 'Identify attendance shortages and students who may need follow-up.', cards: [{ label: 'Below threshold', value: '5 students', note: 'Illustrative class data' }, { label: 'Sessions missed', value: '12', note: 'Across the current term' }, { label: 'Follow-ups due', value: '3', note: 'Review with students' }], children: [{ label: 'Below threshold', description: 'Review students whose attendance is below the class threshold.' }, { label: 'Shortage list', description: 'See missed sessions and follow-up status for students with attendance shortages.' }, { label: 'Student attendance history', description: 'Review individual attendance trends across the current term.' }] },
      { label: 'Reports', icon: BarChart3, description: 'Review class progress, attendance summaries, and academic reports.', cards: [{ label: 'Reports ready', value: '8', note: 'Available for review' }, { label: 'Attendance summary', value: '88%', note: 'Illustrative class average' }, { label: 'Last updated', value: 'Today', note: 'Sample classroom data' }], children: [{ label: 'Weekly report', description: 'Review this week’s attendance and class participation.' }, { label: 'Monthly report', description: 'Compare weekly attendance trends across the month.' }, { label: 'Semester report', description: 'Review semester attendance and subject summaries.' }] },
      { label: 'Academic Notes', icon: BookOpen, badge: '2', description: 'Keep lesson notes, classroom observations, and academic follow-ups organized.', cards: [{ label: 'Class notes', value: '8', note: 'Across recent lessons' }, { label: 'Follow-ups', value: '3', note: 'Items to revisit' }, { label: 'Latest note', value: 'Science', note: 'Updated today' }], children: [{ label: 'Student remarks', description: 'Review individual student feedback, strengths, and follow-up remarks.' }, { label: 'Class notes', description: 'Browse lesson notes and classroom updates for your class.' }, { label: 'Academic observations', description: 'Track learning patterns, progress, and areas needing support.' }] },
      { label: 'Notifications', icon: Bell, description: 'Stay informed about attendance, classroom updates, and school announcements.', cards: [{ label: 'Unread updates', value: '3', note: 'Review recent activity' }, { label: 'Attendance alerts', value: '2', note: 'Students need follow-up' }, { label: 'Reminders', value: 'On', note: 'Classroom notifications enabled' }], children: [{ label: 'Student alerts', description: 'Review attendance, learning, and follow-up alerts for your students.' }, { label: 'Class announcements', description: 'Read important updates and announcements for your class.' }] },
      { label: 'Timetable', icon: CalendarDays, description: 'View your class schedule, lessons, and upcoming school activities.', cards: [{ label: 'Today’s classes', value: '5', note: 'Sample daily schedule' }, { label: 'Next lesson', value: 'Science', note: '10:30 AM · Room 12' }, { label: 'Upcoming activity', value: 'Class meeting', note: 'Tomorrow · 9:00 AM' }] },
    ],
  },
  hod: {
    title: 'Department leadership',
    items: [
      { label: 'Student Management', icon: Users, description: 'Review student records, enrollment, and academic progress across the department.', cards: [{ label: 'Active students', value: '640', note: 'Across department programs' }, { label: 'New enrollments', value: '24', note: 'This term' }, { label: 'Needs follow-up', value: '12', note: 'Review student progress' }] },
      { label: 'Faculty Management', icon: UserRound, description: 'Manage faculty assignments, teaching workloads, and department coordination.', cards: [{ label: 'Faculty members', value: '24', note: 'Across the department' }, { label: 'Assignments', value: '18', note: 'Teaching allocations' }, { label: 'Reviews due', value: '4', note: 'This month' }] },
      { label: 'Class Management', icon: BookOpen, description: 'Organize classes, sections, and academic schedules across your department.', cards: [{ label: 'Active classes', value: '32', note: 'Across department programs' }, { label: 'Sections', value: '18', note: 'Currently scheduled' }, { label: 'Planning items', value: '3', note: 'Awaiting coordination' }] },
      { label: 'Manual Data Entry', icon: ClipboardList, description: 'Create department records, enroll students, allocate faculty, and enter attendance and staff time.', cards: [{ label: 'Student records', value: 'Live', note: 'Linked to registered accounts' }, { label: 'Academic records', value: 'Live', note: 'Classes, subjects, and allocations' }, { label: 'Time records', value: 'Live', note: 'Staff check-in and check-out' }] },
      { label: 'Timetable', icon: CalendarDays, description: 'Review and coordinate department timetables and upcoming sessions.', cards: [{ label: 'Today’s sessions', value: '28', note: 'Across the department' }, { label: 'Schedule changes', value: '2', note: 'Pending review' }, { label: 'Next review', value: 'Tomorrow', note: 'Department timetable' }] },
      { label: 'Attendance Monitoring', icon: ClipboardCheck, description: 'Monitor attendance trends across classes and identify patterns that need attention.', cards: [{ label: 'Department average', value: '92%', note: 'Illustrative term average' }, { label: 'Classes reporting', value: '28 of 32', note: 'Attendance submitted' }, { label: 'Needs review', value: '5 classes', note: 'Check recent attendance' }] },
      { label: 'Shortage Management', icon: BellRing, description: 'Review attendance shortages and coordinate timely student and faculty follow-ups.', cards: [{ label: 'Students below threshold', value: '18', note: 'Illustrative department data' }, { label: 'Classes flagged', value: '5', note: 'Attendance shortage detected' }, { label: 'Follow-ups due', value: '7', note: 'Coordinate with class teachers' }] },
      { label: 'Reports', icon: BarChart3, description: 'Access department reports on student progress, attendance, and academic activity.', cards: [{ label: 'Reports ready', value: '8', note: 'Available for review' }, { label: 'Needs attention', value: '2', note: 'Follow up with faculty' }, { label: 'Last updated', value: 'Today', note: 'Illustrative sample data' }] },
      { label: 'Academic Notes', icon: BookOpen, description: 'Keep department decisions, academic notes, and follow-up items organized.', cards: [{ label: 'Department notes', value: '14', note: 'Across recent meetings' }, { label: 'Open follow-ups', value: '6', note: 'Items to revisit' }, { label: 'Latest update', value: 'Today', note: 'Academic coordination' }] },
      { label: 'User Management & Settings', icon: Workflow, description: 'Manage department user access, roles, and workspace preferences.', cards: [{ label: 'Active users', value: '32', note: 'Faculty and staff' }, { label: 'Pending access', value: '2', note: 'Requests for review' }, { label: 'Settings status', value: 'Up to date', note: 'Department preferences' }] },
    ],
  },
}

const roleToDashboard: Record<string, DashboardProfileId> = {
  student: 'donor',
  faculty: 'hospital',
  class_teacher: 'bloodBank',
  hod: 'hod',
}

const dashboardProfileOptions: Array<{ id: DashboardProfileId; label: string; description: string; icon: typeof UserRound }> = [
  { id: 'donor', label: 'Student Dashboard', description: 'Student profile and learning', icon: UserRound },
  { id: 'hospital', label: 'Faculty Dashboard', description: 'Classes and attendance', icon: Hospital },
  { id: 'bloodBank', label: 'Class Teacher Dashboard', description: 'Classroom and student follow-up', icon: Users },
  { id: 'hod', label: 'HOD Dashboard', description: 'Department administration', icon: ShieldCheck },
]

type ERPWorkspaceData = {
  role: string
  classes: Array<{ id: string; name: string; code: string; academicYear: string; semester: string }>
  timetable: Array<{ id: string; dayOfWeek: number; startsAt: string; endsAt: string; room: string; className: string; subjectName: string }>
  teachingAssignments: Array<{ id: string; className: string; subjectName: string }>
  announcements: Array<{ id: string; title: string; body: string; publishedAt: Date }>
  notes: Array<{ id: string; title: string; body: string; visibility: string; classSubjectId: string | null; createdAt: Date }>
}

export default function ERPApp({ initialRole, userName, workspace, previewMode, authenticated, initialSection = 'Overview', initialProfile }: { initialRole: string; userName: string; workspace: ERPWorkspaceData; previewMode: boolean; authenticated: boolean; initialSection?: string; initialProfile?: DashboardProfileId }) {
  const roleProfile = roleToDashboard[initialRole] ?? 'donor'
  const requestedProfile = initialProfile ?? roleProfile
  const [active, setActive] = useState(initialSection === 'Attendance' && requestedProfile === 'hospital' ? 'Attendance' : 'Overview')
  const [activeSubfeatureLabel, setActiveSubfeatureLabel] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedProfile, setSelectedProfile] = useState<DashboardProfileId>(requestedProfile)
  const [profileNameOverrides, setProfileNameOverrides] = useState<Partial<Record<DashboardProfileId, string>>>({})
  const [profileOccupationOverrides, setProfileOccupationOverrides] = useState<Partial<Record<DashboardProfileId, string>>>({})
  const [copyTone, setCopyTone] = useState<'friendly' | 'modern' | 'professional'>('friendly')
  const activeProfileBase = selectedProfile === roleProfile
    ? { ...initialDashboardProfiles[roleProfile], name: userName }
    : initialDashboardProfiles[selectedProfile]
  const activeProfile = {
    ...activeProfileBase,
    name: profileNameOverrides[selectedProfile] ?? activeProfileBase.name,
    occupation: profileOccupationOverrides[selectedProfile] ?? activeProfileBase.occupation,
  }
  const selectedDashboardLabel = dashboardProfileOptions.find((profile) => profile.id === selectedProfile)?.label ?? 'Student Dashboard'
  const liveDataEnabled = !previewMode && selectedProfile === roleProfile
  const selectedDashboardSection = dashboardSections[selectedProfile]
  const activeFeature = selectedDashboardSection.items.find((item) => item.label === active || item.children?.some((child) => child.label === active))
  const activeSubfeature = activeFeature?.children?.find((child) => child.label === activeSubfeatureLabel) ?? activeFeature?.children?.find((child) => child.label === active)
  const relatedDestinations = (relatedDashboardDestinations[`${selectedProfile}:${active}`] ?? []).filter((destination) => destination.profile === roleProfile)
  const isDashboardFeature = Boolean(activeFeature)
  const navigateToDashboardFeature = (destination: DashboardDestination) => {
    if (destination.profile !== roleProfile) return
    setSelectedProfile(roleProfile)
    setActive(destination.label)
    setActiveSubfeatureLabel(null)
    setSidebarOpen(false)
  }
  const quickAlert = {
    donor: { label: 'Open academic notes', target: 'Academic Notes' },
    hospital: { label: 'Open my classes', target: 'My Classes' },
    bloodBank: { label: 'Open notifications', target: 'Notifications' },
    hod: { label: 'Open reports', target: 'Reports' },
  }[selectedProfile]
  const [analyticsTickets, setAnalyticsTickets] = useState<AnalyticsTicket[]>(initialAnalyticsTickets)
  const [demoMode, setDemoMode] = useState(false)
  const [demoDialogOpen, setDemoDialogOpen] = useState(false)
  const [demoQuery, setDemoQuery] = useState('')
  const [actionTicket, setActionTicket] = useState<AnalyticsTicket | null>(null)
  const [humanOverrideNotice, setHumanOverrideNotice] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatQuery, setChatQuery] = useState('')
  const [chatMessages, setChatMessages] = useState([{ role: 'assistant', text: 'Hi, I’m Lucent. Tell me what you need help with and I’ll guide you step by step.' }])
  const [chatGuide, setChatGuide] = useState<string[]>([])

  const sendChatQuery = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const message = chatQuery.trim()
    if (!message) return

    const query = message.toLowerCase()
    const route = query.includes('customer') || query.includes('continent') || query.includes('user')
      ? 'Customers'
      : query.includes('analytics') || query.includes('chart') || query.includes('trend')
        ? 'Analytics'
        : query.includes('ticket') || query.includes('query') || query.includes('case')
          ? 'All Tickets'
          : query.includes('human') || query.includes('attention') || query.includes('urgent')
            ? 'Inbox'
            : 'Overview'
    const routeMessage = route === 'Customers'
      ? 'I understand you need customer context. I’m opening Customers so you can review the account and continent details.'
      : route === 'Analytics'
        ? 'I understand you need performance context. I’m opening Analytics so you can review the charts and trends.'
        : route === 'All Tickets'
          ? 'I understand you want to investigate a query. I’m opening All Tickets so you can review the full record.'
          : route === 'Inbox'
            ? 'I understand this needs attention. I’m opening Inbox so you can handle the human follow-up.'
            : 'I understand you need a workspace overview. I’m opening Overview to help you find the right starting point.'
    const guide = route === 'Customers'
      ? ['Open the matching customer record.', 'Review recent activity and related tickets.', 'Use the customer context to decide the next response.']
      : route === 'Analytics'
        ? ['Review the main trend or chart.', 'Compare the timeframe and channel breakdown.', 'Use the insight to prioritize the next action.']
        : route === 'All Tickets'
          ? ['Open the matching query record.', 'Review its keywords, department, and priority.', 'Route it to Inbox when a human response is needed.']
          : route === 'Inbox'
            ? ['Open the urgent or human-attention ticket.', 'Review the conversation context.', 'Send the response or escalate it to the right teammate.']
            : ['Start with the workspace summary.', 'Use the sidebar to open Analytics, All Tickets, or Customers.', 'Ask Lucent another question whenever you need a guided path.']

    setChatMessages((current) => [...current, { role: 'user', text: message }, { role: 'assistant', text: routeMessage }])
    setChatGuide(guide)
    setActive(route)
    setChatQuery('')
  }

  const confirmHumanOverride = () => {
    if (actionTicket) setAnalyticsTickets((current) => current.filter((ticket) => ticket.id !== actionTicket.id))
    setHumanOverrideNotice(true)
    setActionTicket(null)
    window.setTimeout(() => setHumanOverrideNotice(false), 3200)
  }

  const addDemoTicket = (message: string) => {
    const cleanMessage = message.trim()
    if (!cleanMessage) return
    setAnalyticsTickets((current) => [{ id: `#QX-${1050 + current.length}`, message: cleanMessage, category: 'General inquiry', department: 'Support', priority: 'Normal', confidence: '91%', reasoning: 'Demo query classified in real time', status: 'Open', action: 'Assign to support' }, ...current])
    setActive('Analytics')
    setDemoQuery('')
    setDemoDialogOpen(false)
  }
  const toggleDemoMode = () => {
    setDemoMode((enabled) => {
      const nextEnabled = !enabled
      setDemoDialogOpen(nextEnabled)
      return nextEnabled
    })
  }

  const selectItem = (label: string) => {
    const selectedItem = selectedDashboardSection.items.find((item) => item.label === label)
    const parentItem = selectedDashboardSection.items.find((item) => item.children?.some((child) => child.label === label))
    if (selectedProfile === 'bloodBank' && parentItem) {
      setActive(parentItem.label)
      setActiveSubfeatureLabel(label)
    } else {
      setActive(label)
      setActiveSubfeatureLabel(selectedProfile === 'bloodBank' && selectedItem?.children?.length ? selectedItem.children[0].label : null)
    }
    setSidebarOpen(false)
  }

  return (
    <main className={`app-shell text-style-${copyTone} ${pulseDashboardPages.includes(active) ? 'pulse-shell' : ''} ${demoDialogOpen ? 'demo-open' : ''}`}>
      <div className="aurora aurora-one" />
      <div className="aurora aurora-two" />
      <div className="mobile-topbar glass-panel">
        <button className="icon-button" type="button" aria-label="Open navigation" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu /></button>
        <div className="brand-mark small"><Sparkles /></div>
        <span className="mobile-title" aria-live="polite">{active}</span>
        <button className="icon-button" type="button" aria-label={quickAlert.label} title={quickAlert.label} onClick={() => selectItem(quickAlert.target)}><Bell /></button>
      </div>

      <aside className={`sidebar glass-panel ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header sidebar-header-minimal">
          <button className="icon-button close-sidebar" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X /></button>
        </div>
        <details className="profile-dashboard-menu">
          <summary className="profile-panel glass-inset" aria-label={`Open dashboard and text options for ${activeProfile.name}`}>
            <span className="avatar user-avatar">{activeProfile.name.split(' ').map((part) => part[0]).join('')}</span>
            <span className="workspace-copy"><strong>{activeProfile.name}</strong><span>{activeProfile.occupation}</span></span>
            <ChevronDown className="profile-dashboard-chevron" aria-hidden="true" />
          </summary>
          <div className="profile-dashboard-popover">
            <div className="dashboard-profile-list" role="group" aria-label="Choose a dashboard profile">
              {dashboardProfileOptions.map((profile) => {
                const ProfileIcon = profile.icon
                return <button type="button" key={profile.id} aria-pressed={selectedProfile === profile.id} className={`dashboard-profile-option ${selectedProfile === profile.id ? 'selected' : ''}`} onClick={() => { setSelectedProfile(profile.id); setActive(profile.id === 'hospital' ? 'Attendance' : 'Overview'); setActiveSubfeatureLabel(null) }}>
                  <span className="dashboard-profile-avatar"><ProfileIcon aria-hidden="true" /></span>
                  <span><strong>{profile.label}</strong><small>{profile.description}</small></span>
                  {selectedProfile === profile.id && <Check aria-hidden="true" />}
                </button>
              })}
            </div>
            <fieldset className="dashboard-profile-editor">
              <label className="sr-only" htmlFor="profile-display-name">Display name</label>
              <input id="profile-display-name" type="text" name="displayName" placeholder="Name" autoComplete="name" maxLength={60} value={activeProfile.name} onChange={(event) => setProfileNameOverrides((current) => ({ ...current, [selectedProfile]: event.target.value }))} />
              <label className="sr-only" htmlFor="profile-occupation">Occupation</label>
              <input id="profile-occupation" type="text" name="occupation" placeholder="Occupation" autoComplete="organization-title" maxLength={60} value={activeProfile.occupation} onChange={(event) => setProfileOccupationOverrides((current) => ({ ...current, [selectedProfile]: event.target.value }))} />
            </fieldset>
            {previewMode && <fieldset className="dashboard-copy-tone">
              <div className="dashboard-copy-tone-options">
                {([
                  { id: 'friendly', label: 'Friendly' },
                  { id: 'modern', label: 'Modern' },
                  { id: 'professional', label: 'Professional' },
                ] as const).map((tone) => <label key={tone.id} className={copyTone === tone.id ? 'selected' : ''}>
                  <input type="radio" name="dashboard-copy-tone" value={tone.id} checked={copyTone === tone.id} onChange={() => setCopyTone(tone.id)} />
                  <span>{tone.label}</span>
                </label>)}
              </div>
            </fieldset>}
          </div>
        </details>
        <nav className="sidebar-nav" aria-label="Primary navigation">
          <NavGroup title="Main" items={mainItems.map((item) => item.label === 'Inbox' ? { ...item, badge: String(analyticsTickets.filter((ticket) => Number.parseInt(ticket.confidence, 10) < 90).length) } : item)} active={active} onSelect={selectItem} />
          <NavGroup title={selectedDashboardSection.title} items={selectedDashboardSection.items} active={active} onSelect={selectItem} hideChildren={selectedProfile === 'bloodBank'} />
          <NavGroup title="HELP & SUPPORT" items={channelItems} active={active} onSelect={selectItem} />
        </nav>

      </aside>

      {sidebarOpen && <button className="sidebar-overlay" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}

      <section className="content-area">
        <div className="brand-topbar" aria-label="EduTrack academic workspace">
          <div className="brand-pill"><img src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/EduTrack-xPQ3QCFzaQOuYRQJ3oZsGB8qPGvEdZ.jpeg" alt="EduTrack" /></div>
        </div>
        <div className="dashboard-content">
          {liveDataEnabled && <ERPLiveSummary workspace={workspace} />}
          {active === 'Overview' ? <DashboardOverview profile={selectedProfile} name={activeProfile.name} onNavigate={selectItem} copyTone={copyTone} /> : pulseDashboardPages.includes(active) ? <PulseOverview activeSection={active} /> : liveDataEnabled && selectedProfile === 'hospital' && ['Attendance', 'Attendance Records', 'Reports'].includes(active) ? <FacultyManualAttendance activeSection={active} onNavigate={selectItem} /> : selectedProfile === 'hospital' && ['Attendance', 'Attendance Records', 'Reports'].includes(active) ? <FacultyAttendanceWorkspace activeSection={active} onNavigate={selectItem} /> : selectedProfile === 'hospital' && active === 'My Classes' ? <FacultyMyClasses profileName={activeProfile.name} /> : activeFeature ? <DashboardFeatureView profileId={selectedProfile} profileTitle={selectedDashboardSection.title} profileName={activeProfile.name} feature={activeFeature} subfeature={activeSubfeature} onSelectSubfeature={setActiveSubfeatureLabel} onDonorNameChange={() => undefined} useLiveData={liveDataEnabled} timetable={workspace.timetable} teachingAssignments={workspace.teachingAssignments} notes={workspace.notes} /> : active === 'Knowledge base' ? <KnowledgeBaseView /> : active === 'WhatsApp' ? <WhatsAppView /> : active === 'E-mail' ? <EmailView /> : active === 'Website chats' ? <WebsiteChatsView /> : active === 'AI Workflow' ? <AIWorkflowView tickets={analyticsTickets} /> : active === 'Customers' ? <CustomersView /> : active === 'Inbox' ? <><InboxView tickets={analyticsTickets.filter((ticket) => Number.parseInt(ticket.confidence, 10) < 90)} onActionClick={setActionTicket} />{humanOverrideNotice && <div className="override-notice" role="status"><span className="override-notice-icon"><Check /></span><span><strong>Issue has been resolved with human override</strong><small>The ticket has been removed from the inbox.</small></span><button type="button" aria-label="Dismiss notification" onClick={() => setHumanOverrideNotice(false)}><X /></button></div>}{actionTicket && <ActionDialog ticket={actionTicket} onClose={() => setActionTicket(null)} onConfirm={confirmHumanOverride} />}</> : active === 'Analytics' ? <><AnalyticsView title="Ticket analytics" tickets={analyticsTickets} onActionClick={setActionTicket} />{humanOverrideNotice && <div className="override-notice" role="status"><span className="override-notice-icon"><Check /></span><span><strong>Issue has been resolved with human override</strong><small>The ticket has been updated and routed for human review.</small></span><button type="button" aria-label="Dismiss notification" onClick={() => setHumanOverrideNotice(false)}><X /></button></div>}{actionTicket && <div className="action-dialog-backdrop" role="presentation" onMouseDown={() => setActionTicket(null)}><div className="action-dialog" role="dialog" aria-modal="true" aria-labelledby="action-dialog-title" onMouseDown={(event) => event.stopPropagation()}><button className="demo-dialog-close" type="button" aria-label="Close action details" onClick={() => setActionTicket(null)}><X /></button><p className="eyebrow">Human action</p><h3 id="action-dialog-title">{Number.parseInt(actionTicket.confidence, 10) < 90 ? 'Action required' : 'Action not required'}</h3><p className="action-dialog-message">{actionTicket.message}</p><dl className="action-dialog-details"><div><dt>Ticket</dt><dd>{actionTicket.id}</dd></div><div><dt>AI confidence</dt><dd>{actionTicket.confidence}</dd></div><div><dt>Reasoning</dt><dd>{actionTicket.reasoning}</dd></div><div><dt>Human override</dt><dd>Fix with human override</dd></div></dl><div className="action-dialog-actions"><button className="text-button" type="button" onClick={() => setActionTicket(null)}>No, keep automated</button><button className="demo-submit override-confirm" type="button" onClick={confirmHumanOverride}>Yes, fix it</button></div></div></div>}</> : active === 'All Tickets' ? <>{humanOverrideNotice && <div className="override-notice" role="status"><span className="override-notice-icon"><Check /></span><span><strong>Issue has been resolved with human override</strong><small>The ticket has been updated and routed for human review.</small></span><button type="button" aria-label="Dismiss notification" onClick={() => setHumanOverrideNotice(false)}><X /></button></div>}<TicketTable tickets={analyticsTickets} onActionClick={setActionTicket} />{actionTicket && <div className="action-dialog-backdrop" role="presentation" onMouseDown={() => setActionTicket(null)}><div className="action-dialog" role="dialog" aria-modal="true" aria-labelledby="all-tickets-action-title" onMouseDown={(event) => event.stopPropagation()}><button className="demo-dialog-close" type="button" aria-label="Close action details" onClick={() => setActionTicket(null)}><X /></button><p className="eyebrow">Human action</p><h3 id="all-tickets-action-title">Action required</h3><p className="action-dialog-message">{actionTicket.message}</p><dl className="action-dialog-details"><div><dt>Ticket</dt><dd>{actionTicket.id}</dd></div><div><dt>AI confidence</dt><dd>{actionTicket.confidence}</dd></div><div><dt>Fix</dt><dd>Fix with human override</dd></div></dl><div className="action-dialog-actions"><button className="text-button" type="button" onClick={() => setActionTicket(null)}>Cancel</button><button className="demo-submit override-confirm" type="button" onClick={confirmHumanOverride}>Yes, fix it</button></div></div></div>}</> : <>
          <section className="hero-card glass-panel">
            <div className="hero-copy">
              <h2>Every conversation,<br /><em>understood.</em></h2>
              <p>Lucent sorts, prioritizes, and routes every incoming ticket so your team can focus on what matters.</p>
              <div className="hero-metrics" aria-label="Overview metrics">
                <div><strong>142</strong><span>Tickets sorted</span></div>
                <div><strong>94.6%</strong><span>Lucent accuracy</span></div>
                <div><strong>14m</strong><span>Average accuracy time</span></div>
                <button className={`demo-ticket-button hero-demo-button demo-toggle ${demoMode ? 'is-on' : ''}`} type="button" role="switch" aria-checked={demoMode} onClick={toggleDemoMode}><span className="demo-toggle-track" aria-hidden="true"><span /></span><span>{demoMode ? 'Demo mode on' : 'Demo mode off'}</span></button>
              </div>
              {demoDialogOpen && <div className="demo-dialog-backdrop" role="presentation" onMouseDown={() => setDemoDialogOpen(false)}><div className="demo-dialog glass-panel" role="dialog" aria-modal="true" aria-labelledby="demo-dialog-title" onMouseDown={(event) => event.stopPropagation()}><button className="demo-dialog-close" type="button" aria-label="Close demo query" onClick={() => setDemoDialogOpen(false)}><X /></button><p className="eyebrow">Live demo mode</p><h3 id="demo-dialog-title">Add a customer query</h3><p>Enter a message and watch it appear at the top of Analytics.</p><form onSubmit={(event) => { event.preventDefault(); addDemoTicket(demoQuery) }}><label htmlFor="demo-query">Customer message</label><textarea id="demo-query" value={demoQuery} onChange={(event) => setDemoQuery(event.target.value)} placeholder="e.g. Where is my latest order?" autoFocus /><div className="demo-dialog-actions"><button className="text-button" type="button" onClick={() => setDemoDialogOpen(false)}>Cancel</button><button className="demo-submit" type="submit" disabled={!demoQuery.trim()}>Classify query</button></div></form></div></div>}
            </div>
            <button className="hero-visual" type="button" aria-label="Open Lucent chat assistant" onClick={() => setChatOpen(true)}><div className="orbit orbit-a" aria-hidden="true" /><div className="orbit orbit-b" aria-hidden="true" /><div className="lucent-logo" aria-hidden="true"><span>L</span></div></button>{chatOpen && <div className="chat-dialog-backdrop" role="presentation" onMouseDown={() => setChatOpen(false)}><section className="chat-dialog" role="dialog" aria-modal="true" aria-labelledby="chat-dialog-title" onMouseDown={(event) => event.stopPropagation()}><button className="demo-dialog-close" type="button" aria-label="Close Lucent chat" onClick={() => setChatOpen(false)}><X /></button><p className="eyebrow">Lucent assistant</p><h3 id="chat-dialog-title">How can I help?</h3><div className="chat-messages" aria-live="polite">{chatMessages.map((message, index) => <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>{message.text}</div>)}{chatGuide.length > 0 && <div className="chat-guide"><p className="eyebrow">Suggested next steps</p><ol>{chatGuide.map((step) => <li key={step}>{step}</li>)}</ol></div>}</div><form className="chat-form" onSubmit={sendChatQuery}><input value={chatQuery} onChange={(event) => setChatQuery(event.target.value)} placeholder="Type your query..." aria-label="Your query" /><button className="demo-submit" type="submit" disabled={!chatQuery.trim()}>Send</button></form></section></div>}
          </section>

          <div className="stats-grid"><StatCard label="Open tickets" value="128" delta="12.5%" icon={Inbox} /><StatCard label="Avg. response time" value="14m" delta="8.2%" icon={Clock3} positive /><StatCard label="Resolution rate" value="86.4%" delta="4.8%" icon={Sparkles} positive /></div>

          <section className="lower-grid">
            <div className="tickets-card glass-panel"><div className="section-heading"><div><p className="eyebrow">Needs your attention</p><h3>Recent tickets</h3></div><button className="text-button" onClick={() => selectItem('Inbox')}>View all <ChevronRight /></button></div><div className="ticket-list">{tickets.map((ticket) => <button className="ticket-row" key={ticket.name} onClick={() => selectItem('Inbox')}><div className={`avatar ticket-avatar ${ticket.tone}`}>{ticket.initials}</div><div className="ticket-main"><strong>{ticket.subject}</strong><span>{ticket.name} · {ticket.time}</span></div><span className={`ticket-tag ${ticket.tone}`}>{ticket.tag}</span><span className={`priority ${ticket.priority.toLowerCase()}`}><i />{ticket.priority}</span><ChevronRight className="row-arrow" /></button>)}</div></div>
            <div className="channels-card glass-panel"><div className="section-heading"><div><p className="eyebrow">Live overview</p><h3>By channel</h3></div></div><div className="pie-wrap"><div className="pie-visual"><div className="pie-chart" role="img" aria-label="642 conversations this week: Website chats 48 percent, E-mail 32 percent, WhatsApp 20 percent" /><div className="pie-total"><strong>642</strong><span>this week</span></div></div><div className="channel-legend"><Legend label="Website chats" value="48%" color="pink" /><Legend label="E-mail" value="32%" color="purple" /><Legend label="WhatsApp" value="20%" color="blue" /></div></div><div className="mini-insight"><Sparkles /><span>Website chats are up <b>24%</b> this week</span></div></div>
          </section>
          </>}
          {active !== 'Overview' && isDashboardFeature && relatedDestinations.length > 0 && <RelatedWorkflowPanel profile={selectedProfile} destinations={relatedDestinations} onNavigate={navigateToDashboardFeature} />}
        </div>
      </section>
    </main>
  )
}

function RelatedWorkflowPanel({ profile, destinations, onNavigate }: { profile: DashboardProfileId; destinations: DashboardDestination[]; onNavigate: (destination: DashboardDestination) => void }) {
  const profileLabels: Record<DashboardProfileId, string> = { donor: 'Student', hospital: 'Faculty', bloodBank: 'Class teacher', hod: 'HOD' }

  return (
    <nav className="related-workflows" aria-label="Related workflows">
      <div className="related-workflows-heading">
        <div><p className="pulse-kicker">CONNECTED WORKFLOWS</p><h2>Continue to a related feature</h2><p>Move between the steps and teams that work together on this task.</p></div>
      </div>
      <div className="related-workflows-list">
        {destinations.map((destination) => (
          <button type="button" key={`${destination.profile}:${destination.label}`} onClick={() => onNavigate(destination)}>
            <span><small>{profileLabels[destination.profile]} dashboard{destination.profile === profile ? ' · current workspace' : ''}</small><strong>{destination.label}</strong></span>
            <ChevronRight aria-hidden="true" />
          </button>
        ))}
      </div>
    </nav>
  )
}

function KnowledgeBaseView() {
  const [resources, setResources] = useState([
    { title: 'Getting started with Lucent', type: 'Guide', updated: 'Updated today', articles: ['Create your first workspace', 'Connect your website chat', 'Understand Lucent routing', 'Invite your support team'] },
    { title: 'Ticket routing playbook', type: 'Playbook', updated: 'Updated yesterday', articles: ['Prioritize urgent tickets', 'Route billing questions', 'Escalate to a human', 'Review routing outcomes', 'Tune Lucent confidence rules'] },
    { title: 'Common customer questions', type: 'FAQ', updated: 'Updated 3 days ago', articles: ['Account access questions', 'Billing and invoices', 'Workspace settings', 'Privacy and data requests', 'Response time expectations', 'Contacting support'] },
  ])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState('')
  const [selectedArticle, setSelectedArticle] = useState('')
  const [openedArticle, setOpenedArticle] = useState('')
  const filteredResources = resources.filter((resource) => `${resource.title} ${resource.type} ${resource.articles.join(' ')}`.toLowerCase().includes(search.toLowerCase()))
  const addResource = () => setResources((current) => [...current, { title: 'New Lucent resource', type: 'Guide', updated: 'Draft resource', articles: ['New article'] }])
  const selectedResource = resources.find((resource) => resource.title === selected)
  return <section className="knowledge-view glass-panel" aria-labelledby="knowledge-title"><div className="knowledge-heading"><div><p className="eyebrow">Knowledge base</p><h2 id="knowledge-title">Give Lucent the right answers.</h2><p>Browse the resources Lucent uses to understand and respond to incoming queries.</p></div><button className="knowledge-add" type="button" onClick={addResource}><span>+</span> Add resource</button></div><label className="knowledge-search"><BookOpen /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your knowledge base..." aria-label="Search your knowledge base" /></label><div className="knowledge-grid">{filteredResources.map((resource) => <button className={`knowledge-card ${selected === resource.title ? 'selected' : ''}`} type="button" key={resource.title} onClick={() => setSelected(selected === resource.title ? '' : resource.title)}><span className="knowledge-card-icon"><BookOpen /></span><span className="knowledge-card-copy"><span>{resource.type}</span><strong>{resource.title}</strong><small>{resource.articles.length} {resource.articles.length === 1 ? 'article' : 'articles'} · {resource.updated}</small></span><ChevronRight /></button>)}</div>{selectedResource && <div className="knowledge-articles"><div><p className="eyebrow">{selectedResource.type}</p><h3>{selectedResource.title}</h3><span>{selectedResource.articles.length} articles</span></div><ol>{selectedResource.articles.map((article) => <li key={article}><button type="button" className="knowledge-article-link" onClick={() => setSelectedArticle(selectedArticle === article ? '' : article)}><BookOpen /><span>{article}</span><ChevronRight /></button>{selectedArticle === article && <div className="knowledge-article-content"><strong>{article}</strong><p>Practical guidance for this topic, including the recommended steps, ownership details, and the best response Lucent should provide.</p><button type="button" className="article-action" onClick={() => setOpenedArticle(article)}>Open article</button></div>}</li>)}</ol></div>}{filteredResources.length === 0 && <p className="knowledge-feedback">No resources match “{search}”.</p>}{openedArticle && <div className="article-reader-backdrop" role="presentation" onMouseDown={() => setOpenedArticle('')}><article className="article-reader" role="dialog" aria-modal="true" aria-labelledby="article-reader-title" onMouseDown={(event) => event.stopPropagation()}><button className="article-reader-close" type="button" aria-label="Close article" onClick={() => setOpenedArticle('')}>×</button><p className="eyebrow">Knowledge base article</p><h3 id="article-reader-title">{openedArticle}</h3><p>This article gives Lucent the context it needs to respond accurately and consistently.</p><ol><li>Review the request and identify the customer&apos;s goal.</li><li>Follow the recommended workspace steps for this topic.</li><li>Escalate to a human when the answer needs additional context.</li></ol><button className="article-action" type="button" onClick={() => setOpenedArticle('')}>Done</button></article></div>}</section>
}

function EmailView() {
  return <section className="email-view glass-panel" aria-labelledby="email-title"><p className="eyebrow">E-mail</p><h2 id="email-title">Reach out to us</h2><p className="email-intro">For any queries, send us an email and our team will get back to you.</p><a className="email-contact-card" href="https://mail.google.com/mail/?view=cm&fs=1&to=deepashreen04@gmail.com&su=Query%20for%20EduTrack&body=Hi%20EduTrack%20team%2C%0A%0AI%20have%20a%20query%20about%20the%20EduTrack%20app." target="_blank" rel="noreferrer"><span className="email-icon"><Mail /></span><span><strong>deepashreen04@gmail.com</strong><small>Contact us for any queries</small></span><ChevronRight /></a></section>
}

function WhatsAppView() {
  return <section className="email-view glass-panel" aria-labelledby="whatsapp-title"><p className="eyebrow">WhatsApp</p><h2 id="whatsapp-title">Reach out to us</h2><p className="email-intro">For any queries, message us on WhatsApp and our team will get back to you.</p><a className="email-contact-card whatsapp-contact-card" href="https://wa.me/919110415648?text=Hi%20EduTrack%20team%2C%0A%0AI%20have%20a%20query%20about%20the%20EduTrack%20app." target="_blank" rel="noreferrer"><span className="email-icon"><MessageCircle /></span><span><strong>+91 91104 15648</strong><small>Message us on WhatsApp for any queries</small></span><ChevronRight /></a></section>
}

function WebsiteChatsView() {
 const [query, setQuery] = useState('')
 const [submittedQuery, setSubmittedQuery] = useState('')
 const [isResponding, setIsResponding] = useState(false)
 const [guide, setGuide] = useState<string[]>([])
 const submitQuery = (event: FormEvent<HTMLFormElement>) => {
   event.preventDefault()
   const trimmedQuery = query.trim()
   if (!trimmedQuery || isResponding) return
   const normalizedQuery = trimmedQuery.toLowerCase()
   const nextGuide = normalizedQuery.includes('ticket') || normalizedQuery.includes('urgent')
     ? ['Open All Tickets from the sidebar.', 'Filter by Urgent priority and review the highlighted keywords.', 'Open the matching ticket and confirm the department.', 'Escalate it from Inbox if a human response is needed.']
     : normalizedQuery.includes('account') || normalizedQuery.includes('login')
       ? ['Open Customers and locate the customer record.', 'Confirm the account details and recent activity.', 'Review the related tickets for the reported issue.', 'Reply through Website chats or route it to Inbox.']
       : normalizedQuery.includes('billing') || normalizedQuery.includes('invoice')
         ? ['Open All Tickets and search for billing or invoice.', 'Review the customer and payment context.', 'Check the Knowledge base for the billing playbook.', 'Escalate to a human when account details need verification.']
         : ['Open AI Workflow to review the keywords detected in your query.', 'Use the highlighted keywords to find the relevant tickets.', 'Open the matching resource in Knowledge base.', 'Contact the team by E-mail or WhatsApp if you need more help.']
   setSubmittedQuery(trimmedQuery)
   setGuide(nextGuide)
   setIsResponding(true)
   window.setTimeout(() => setIsResponding(false), 700)
 }
 return <section className="website-chat-view lucent-welcome glass-panel" aria-labelledby="website-chat-title"><div className="lucent-welcome-copy"><p className="eyebrow">Website chats</p><h2 id="website-chat-title">Hi, my name is Lucent.</h2><p>How can I help you today?</p></div><form className="lucent-query-form" onSubmit={submitQuery}><textarea value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type your query here..." aria-label="Type your query" rows={6} /><div className="lucent-query-actions"><span>{isResponding ? 'Lucent is thinking...' : submittedQuery ? `Received: “${submittedQuery}”` : 'Ask anything about your workspace.'}</span><button type="submit" disabled={!query.trim() || isResponding}>{isResponding ? 'Working...' : 'Ask Lucent'}</button></div></form>{guide.length > 0 && <div className="lucent-guide" aria-live="polite"><p className="eyebrow">Lucent&apos;s suggested path</p><h3>Here&apos;s how to handle it</h3><ol>{guide.map((step) => <li key={step}>{step}</li>)}</ol></div>}</section>
}

function AIWorkflowView({ tickets }: { tickets: AnalyticsTicket[] }) {
  const stopWords = new Set(['the', 'my', 'has', 'not', 'yet', 'still', 'about', 'can’t', 'cant', 'with', 'from', 'this', 'that'])
  const getKeywords = (message: string, category: string) => Array.from(new Set(`${message} ${category}`.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter((word) => word.length > 3 && !stopWords.has(word))))
  return <section className="workflow-view analytics-view glass-panel" aria-labelledby="workflow-title"><div className="analytics-heading"><div><p className="eyebrow">Query intelligence</p><h2 id="workflow-title">AI Workflow</h2><p>Every query is separated below with its important keywords highlighted.</p></div><span className="analytics-count">{tickets.length} queries</span></div><div className="analytics-table-wrap"><table className="analytics-table workflow-table"><thead><tr><th>Query ID</th><th>Keyword</th><th>Department</th><th>Priority</th></tr></thead><tbody>{tickets.map((ticket) => <tr key={ticket.id}><td className="workflow-id-cell"><span className="ticket-id">{ticket.id}</span></td><td className="workflow-keywords-cell"><div className="keyword-list">{getKeywords(ticket.message, ticket.category).map((keyword) => <strong className="query-keyword" key={keyword}>{keyword}</strong>)}</div></td><td>{ticket.department}</td><td><span className={`table-priority ${ticket.priority.toLowerCase()}`}><i />{ticket.priority}</span></td></tr>)}</tbody></table></div></section>
}

function CustomersView() {
  const continents = [
    { name: 'Asia', count: 284 },
    { name: 'Africa', count: 96 },
    { name: 'North America', count: 218 },
    { name: 'South America', count: 124 },
    { name: 'Antarctica', count: 3 },
    { name: 'Europe', count: 176 },
    { name: 'Oceania', count: 72 },
  ]
  const total = continents.reduce((sum, continent) => sum + continent.count, 0)
  return <section className="analytics-view glass-panel" aria-labelledby="customers-title"><div className="analytics-heading"><div><p className="eyebrow">Customer distribution</p><h2 id="customers-title">Customers by continent</h2><p>See where your customer community is growing across the globe.</p></div><span className="analytics-count">{total.toLocaleString()} customers</span></div><div className="analytics-table-wrap"><table className="analytics-table customers-table"><thead><tr><th>Continent</th><th>Total customers</th><th>Share of customers</th><th>Distribution</th></tr></thead><tbody>{continents.map((continent) => <tr key={continent.name}><td className="ticket-id">{continent.name}</td><td><strong className="customer-total">{continent.count.toLocaleString()}</strong></td><td><span className="customer-share">{Math.round((continent.count / total) * 100)}%</span></td><td><span className="customer-distribution"><i style={{ width: `${Math.round((continent.count / total) * 100)}%` }} /></span></td></tr>)}</tbody></table></div></section>
}

function InboxView({ tickets, onActionClick }: { tickets: AnalyticsTicket[]; onActionClick: (ticket: AnalyticsTicket) => void }) {
  return <section className="inbox-view glass-panel"><div className="analytics-heading"><div><p className="eyebrow">Human attention</p><h2>Inbox</h2><p>Tickets waiting for a human action. Resolved issues leave this list automatically.</p></div><span className="analytics-count">{tickets.length} action required</span></div>{tickets.length ? <div className="inbox-list">{tickets.map((ticket) => <button className="inbox-ticket" key={ticket.id} type="button" onClick={() => onActionClick(ticket)}><span className="inbox-ticket-copy"><strong>{ticket.message}</strong><small>{ticket.id} · {ticket.category} · {ticket.confidence} confidence</small></span><span className="human-action-badge required">Action required</span><ChevronRight /></button>)}</div> : <div className="inbox-empty"><span className="override-notice-icon"><Check /></span><div><strong>Inbox is clear</strong><p>All human-action issues have been resolved.</p></div></div>}</section>
}

function ActionDialog({ ticket, onClose, onConfirm }: { ticket: AnalyticsTicket; onClose: () => void; onConfirm: () => void }) {
  return <div className="action-dialog-backdrop" role="presentation" onMouseDown={onClose}><div className="action-dialog" role="dialog" aria-modal="true" aria-labelledby="inbox-action-title" onMouseDown={(event) => event.stopPropagation()}><button className="demo-dialog-close" type="button" aria-label="Close action details" onClick={onClose}><X /></button><p className="eyebrow">Human action</p><h3 id="inbox-action-title">Action required</h3><p className="action-dialog-message">{ticket.message}</p><dl className="action-dialog-details"><div><dt>Ticket</dt><dd>{ticket.id}</dd></div><div><dt>AI confidence</dt><dd>{ticket.confidence}</dd></div><div><dt>Fix</dt><dd>Fix with human override</dd></div></dl><div className="action-dialog-actions"><button className="text-button" type="button" onClick={onClose}>Cancel</button><button className="demo-submit override-confirm" type="button" onClick={onConfirm}>Yes, fix it</button></div></div></div>
}

function TicketTable({ tickets, onActionClick }: { tickets: AnalyticsTicket[]; onActionClick: (ticket: AnalyticsTicket) => void }) {
  return <section className="analytics-view glass-panel" aria-labelledby="all-tickets-title"><div className="analytics-heading"><div><p className="eyebrow">Workspace tickets</p><h2 id="all-tickets-title">All tickets</h2><p>Review every classified conversation and its current status.</p></div><span className="analytics-count">{tickets.length} tickets</span></div><div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>ID</th><th>Customer message</th><th>Category</th><th>Department</th><th>Priority</th><th>AI confidence</th><th>Reasoning</th><th>Status</th><th>Human action</th></tr></thead><tbody>{tickets.map((ticket) => { const actionRequired = Number.parseInt(ticket.confidence, 10) < 90; return <tr key={ticket.id}><td className="ticket-id">{ticket.id}</td><td className="message-cell">{ticket.message}</td><td>{ticket.category}</td><td>{ticket.department}</td><td><span className={`table-priority ${ticket.priority.toLowerCase()}`}><i />{ticket.priority}</span></td><td className="confidence-cell">{ticket.confidence}</td><td className="reasoning-cell">{ticket.reasoning}</td><td><span className={`table-status-select ${ticket.status.toLowerCase().replace(' ', '-')}`}>{ticket.status}</span></td><td className="human-action-cell"><button type="button" className={`human-action-badge ${actionRequired ? 'required' : 'not-required'}`} onClick={() => onActionClick(ticket)}>{actionRequired ? 'Action required' : 'Action not required'}</button></td></tr>})}</tbody></table></div></section>
}

function AnalyticsView({ title, tickets }: { title: string; tickets: AnalyticsTicket[]; onActionClick: (ticket: AnalyticsTicket) => void }) {
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar')
  const chartData = useMemo(() => Object.entries(tickets.reduce<Record<string, number>>((counts, ticket) => { counts[ticket.category] = (counts[ticket.category] ?? 0) + 1; return counts }, {} )).map(([category, count]) => ({ category, value: count })), [tickets])
  const colors = ['#5968df', '#83a7c8', '#d9a85d', '#9a7bc1', '#6bb18b']
  return <section className="analytics-view glass-panel" aria-labelledby="analytics-title">
    <div className="analytics-heading"><div><p className="eyebrow">Workspace insights</p><h2 id="analytics-title">{title}</h2><p>Track classified conversations by category with a live visual summary.</p></div><div className="analytics-actions"><span className="analytics-count">{tickets.length} tickets</span></div></div>
    <div className="chart-toolbar" role="group" aria-label="Chart type"><span>View as</span>{(['bar', 'line', 'pie'] as const).map((type) => <button key={type} type="button" className={`chart-toggle ${chartType === type ? 'active' : ''}`} onClick={() => setChartType(type)}>{type === 'bar' ? 'Bar chart' : type === 'line' ? 'Line chart' : 'Pie chart'}</button>)}</div>
    <div className="analytics-chart" aria-label={`${chartType} chart showing tickets by category`}>
      <ResponsiveContainer width="100%" height="100%">{chartType === 'bar' ? <RechartsBarChart data={chartData} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(112,126,157,.16)" /><XAxis dataKey="category" tick={{ fill: '#7b879b', fontSize: 10 }} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tick={{ fill: '#7b879b', fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(255,255,255,.8)', background: '#fffdf1', fontSize: 11 }} /><Bar dataKey="value" name="Tickets" radius={[8, 8, 0, 0]} fill="#5968df" /></RechartsBarChart> : chartType === 'line' ? <RechartsLineChart data={chartData} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(112,126,157,.16)" /><XAxis dataKey="category" tick={{ fill: '#7b879b', fontSize: 10 }} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tick={{ fill: '#7b879b', fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(255,255,255,.8)', background: '#fffdf1', fontSize: 11 }} /><Line type="monotone" dataKey="value" name="Tickets" stroke="#5968df" strokeWidth={3} dot={{ r: 5, fill: '#5968df' }} /></RechartsLineChart> : <RechartsPieChart><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(255,255,255,.8)', background: '#fffdf1', fontSize: 11 }} /><RechartsLegend verticalAlign="bottom" height={28} wrapperStyle={{ fontSize: 10 }} /><Pie data={chartData} dataKey="value" nameKey="category" cx="50%" cy="45%" outerRadius="68%" paddingAngle={3}>{chartData.map((entry, index) => <Cell key={entry.category} fill={colors[index % colors.length]} />)}</Pie></RechartsPieChart>}</ResponsiveContainer>
    </div>
  </section>
}

const classRoster = [
  { name: 'Maya Chen', id: 'STU-1042', email: 'maya.chen@student.edu', attendance: '96%', status: 'On track' },
  { name: 'Noah Williams', id: 'STU-1087', email: 'noah.williams@student.edu', attendance: '88%', status: 'On track' },
  { name: 'Aisha Patel', id: 'STU-1103', email: 'aisha.patel@student.edu', attendance: '72%', status: 'Follow up' },
  { name: 'Ethan Brooks', id: 'STU-1128', email: 'ethan.brooks@student.edu', attendance: '94%', status: 'On track' },
  { name: 'Sofia Martinez', id: 'STU-1151', email: 'sofia.martinez@student.edu', attendance: '81%', status: 'On track' },
]

function ClassTeacherMyClass({ feature, profileTitle, profileName, subfeature }: { feature: DashboardFeature; profileTitle: string; profileName: string; subfeature?: DashboardSubfeature }) {
  const [search, setSearch] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(classRoster[0])
  const title = subfeature?.label ?? feature.label
  const students = classRoster.filter((student) => `${student.name} ${student.id} ${student.email}`.toLowerCase().includes(search.toLowerCase()))

  return <section className="pulse-overview dashboard-feature-view" aria-labelledby="class-teacher-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="class-teacher-title">{title}</h1><p className="pulse-intro">{subfeature?.description ?? feature.description}</p></div><span className="pulse-ai-chip"><BookOpen aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Demonstration class roster. Confirm records with your institution.</div>
    {!subfeature && <section className="pulse-metric-grid" aria-label="Class summary">{feature.cards.map((card) => <article className="pulse-metric-card" key={card.label}><div className="pulse-metric-top"><span>{card.label}</span><span className="pulse-metric-icon red"><BookOpen aria-hidden="true" /></span></div><strong className="pulse-metric-value">{card.value}</strong><div className="pulse-metric-foot"><span>{card.note}</span></div></article>)}</section>}
    {(!subfeature || subfeature.label === 'Student list') && <section className="pulse-panel" aria-labelledby="class-roster-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">CLASS 10 · SECTION A</p><h2 id="class-roster-title">Student list</h2><p>Find a student and select a row to preview their profile.</p></div><label className="class-roster-search"><Search aria-hidden="true" /><span className="sr-only">Search students</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or student ID" /></label></div><div className="class-roster-table-wrap"><table className="class-roster-table"><thead><tr><th scope="col">Student</th><th scope="col">Student ID</th><th scope="col">Attendance</th><th scope="col">Status</th></tr></thead><tbody>{students.map((student) => <tr key={student.id} tabIndex={0} aria-label={`View profile for ${student.name}`} onClick={() => setSelectedStudent(student)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedStudent(student) } }}><td><strong>{student.name}</strong><small>{student.email}</small></td><td>{student.id}</td><td>{student.attendance}</td><td><span className={`class-roster-status ${student.status === 'Follow up' ? 'needs-follow-up' : ''}`}>{student.status}</span></td></tr>)}{students.length === 0 && <tr><td colSpan={4}>No students match that search.</td></tr>}</tbody></table></div></section>}
    {subfeature?.label === 'Student profiles' && <section className="pulse-panel" aria-labelledby="student-profile-preview"><div className="pulse-section-heading"><div><p className="pulse-kicker">STUDENT PROFILE</p><h2 id="student-profile-preview">{selectedStudent.name}</h2><p>{selectedStudent.id} · {selectedStudent.email}</p></div></div><div className="pulse-metric-grid"><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Attendance</span></div><strong className="pulse-metric-value">{selectedStudent.attendance}</strong><div className="pulse-metric-foot"><span>Current term snapshot</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Class status</span></div><strong className="pulse-metric-value">{selectedStudent.status}</strong><div className="pulse-metric-foot"><span>Based on illustrative records</span></div></article></div><div className="class-profile-picker"><label htmlFor="profile-student">View another student</label><select id="profile-student" value={selectedStudent.id} onChange={(event) => setSelectedStudent(classRoster.find((student) => student.id === event.target.value) ?? classRoster[0])}>{classRoster.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></div></section>}
    {subfeature?.label === 'Class details' && <section className="pulse-panel" aria-labelledby="class-details-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">YOUR ASSIGNMENT</p><h2 id="class-details-title">Class 10 · Section A</h2><p>Overview of your homeroom and current term.</p></div></div><div className="class-details-grid"><article><span>Class teacher</span><strong>{profileName}</strong></article><article><span>Academic year</span><strong>2026–27</strong></article><article><span>Classroom</span><strong>Room 12 · North Wing</strong></article><article><span>Class size</span><strong>32 students</strong></article><article><span>Class hours</span><strong>Mon–Fri · 8:30 AM–3:00 PM</strong></article><article><span>Homeroom subject</span><strong>Science</strong></article></div></section>}
  </section>
}

function ClassTeacherAttendance({ feature, profileTitle, profileName, subfeature }: { feature: DashboardFeature; profileTitle: string; profileName: string; subfeature?: DashboardSubfeature }) {
  const [search, setSearch] = useState('')
  const view = subfeature?.label ?? 'Daily attendance'
  const absentStudents = [
    { name: 'Aisha Patel', id: 'STU-1103', reason: 'Parent reported sick leave', contact: 'aisha.patel@student.edu' },
    { name: 'Sofia Martinez', id: 'STU-1151', reason: 'No reason provided yet', contact: 'sofia.martinez@student.edu' },
    { name: 'Liam Johnson', id: 'STU-1194', reason: 'Awaiting confirmation', contact: 'liam.johnson@student.edu' },
    { name: 'Olivia Davis', id: 'STU-1208', reason: 'Parent reported appointment', contact: 'olivia.davis@student.edu' },
  ]
  const filteredAbsent = absentStudents.filter((student) => `${student.name} ${student.id} ${student.reason}`.toLowerCase().includes(search.toLowerCase()))
  const dailyRecords = [
    { ...classRoster[0], status: 'Present', time: '8:24 AM' },
    { ...classRoster[1], status: 'Present', time: '8:31 AM' },
    { ...classRoster[2], status: 'Absent', time: '—' },
    { ...classRoster[3], status: 'Late', time: '8:52 AM' },
    { ...classRoster[4], status: 'Absent', time: '—' },
  ]
  const subjects = [{ name: 'Mathematics', present: 29, total: 32 }, { name: 'Science', present: 30, total: 32 }, { name: 'English', present: 27, total: 32 }, { name: 'History', present: 31, total: 32 }]

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="attendance-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="attendance-title">{view}</h1><p className="pulse-intro">{subfeature?.description ?? feature.description}</p></div><span className="pulse-ai-chip"><ClipboardCheck aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Demonstration attendance records for Class 10 · Section A.</div>
    {view === 'Daily attendance' && <>
      <section className="pulse-metric-grid attendance-metrics" aria-label="Daily attendance summary"><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Present</span></div><strong className="pulse-metric-value">28</strong><div className="pulse-metric-foot"><span>of 32 students</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Absent</span></div><strong className="pulse-metric-value">4</strong><div className="pulse-metric-foot"><span>Follow-up recommended</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Late arrivals</span></div><strong className="pulse-metric-value">2</strong><div className="pulse-metric-foot"><span>Today</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Attendance rate</span></div><strong className="pulse-metric-value">87.5%</strong><div className="pulse-metric-foot"><span>Today’s class average</span></div></article></section>
      <section className="pulse-panel" aria-labelledby="daily-records-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">CLASS 10 · SECTION A</p><h2 id="daily-records-title">Today’s check-in</h2><p>Attendance status and arrival time for students.</p></div><span className="attendance-date">Today · 29 Nov 2026</span></div><div className="class-roster-table-wrap"><table className="class-roster-table"><thead><tr><th scope="col">Student</th><th scope="col">Student ID</th><th scope="col">Status</th><th scope="col">Arrival</th></tr></thead><tbody>{dailyRecords.map((student) => <tr key={student.id}><td><strong>{student.name}</strong></td><td>{student.id}</td><td><span className={`class-roster-status attendance-status-${student.status.toLowerCase()}`}>{student.status}</span></td><td>{student.time}</td></tr>)}</tbody></table></div></section>
    </>}
    {view === 'Subject-wise attendance' && <section className="pulse-panel" aria-labelledby="subject-attendance-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">CURRENT TERM</p><h2 id="subject-attendance-title">Attendance by subject</h2><p>Attendance recorded across scheduled lessons.</p></div></div><div className="subject-attendance-list">{subjects.map((subject) => { const rate = Math.round(subject.present / subject.total * 100); return <article className="subject-attendance-row" key={subject.name}><div className="subject-attendance-heading"><strong>{subject.name}</strong><span>{rate}% <small>({subject.present} / {subject.total} attended)</small></span></div><div className="subject-attendance-track" role="progressbar" aria-label={`${subject.name} attendance`} aria-valuenow={rate} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${rate}%` }} /></div></article> })}</div></section>}
    {view === 'Absent students' && <section className="pulse-panel" aria-labelledby="absent-students-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">FOLLOW-UP LIST</p><h2 id="absent-students-title">Absent students</h2><p>Review reported reasons and follow up where needed.</p></div><label className="class-roster-search"><Search aria-hidden="true" /><span className="sr-only">Search absent students</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search absent students" /></label></div><div className="class-roster-table-wrap"><table className="class-roster-table"><thead><tr><th scope="col">Student</th><th scope="col">Student ID</th><th scope="col">Reported reason</th><th scope="col">Contact</th></tr></thead><tbody>{filteredAbsent.map((student) => <tr key={student.id}><td><strong>{student.name}</strong></td><td>{student.id}</td><td>{student.reason}</td><td><a href={`mailto:${student.contact}`}>{student.contact}</a></td></tr>)}{filteredAbsent.length === 0 && <tr><td colSpan={4}>No absent students match that search.</td></tr>}</tbody></table></div></section>}
  </section>
}

function ClassTeacherTimetable({ feature, profileTitle, profileName }: { feature: DashboardFeature; profileTitle: string; profileName: string }) {
  const [view, setView] = useState<'class' | 'subject'>('class')
  const week = [
    { day: 'Monday', lessons: [{ time: '8:30 – 9:20', subject: 'Science', room: 'Room 12' }, { time: '9:30 – 10:20', subject: 'English', room: 'Room 8' }, { time: '10:30 – 11:20', subject: 'Mathematics', room: 'Room 12' }] },
    { day: 'Tuesday', lessons: [{ time: '8:30 – 9:20', subject: 'Mathematics', room: 'Room 12' }, { time: '9:30 – 10:20', subject: 'History', room: 'Room 6' }, { time: '11:30 – 12:20', subject: 'Science', room: 'Lab 2' }] },
    { day: 'Wednesday', lessons: [{ time: '9:30 – 10:20', subject: 'English', room: 'Room 8' }, { time: '10:30 – 11:20', subject: 'Science', room: 'Room 12' }, { time: '1:00 – 1:50', subject: 'Mathematics', room: 'Room 12' }] },
    { day: 'Thursday', lessons: [{ time: '8:30 – 9:20', subject: 'History', room: 'Room 6' }, { time: '10:30 – 11:20', subject: 'Mathematics', room: 'Room 12' }, { time: '11:30 – 12:20', subject: 'English', room: 'Room 8' }] },
    { day: 'Friday', lessons: [{ time: '8:30 – 9:20', subject: 'Science', room: 'Lab 2' }, { time: '9:30 – 10:20', subject: 'Mathematics', room: 'Room 12' }, { time: '1:00 – 1:50', subject: 'English', room: 'Room 8' }] },
  ]
  const subjectSchedule = [
    { subject: 'Mathematics', teacher: profileName, sessions: [{ day: 'Monday', time: '10:30 – 11:20', room: 'Room 12' }, { day: 'Tuesday', time: '8:30 – 9:20', room: 'Room 12' }, { day: 'Wednesday', time: '1:00 – 1:50', room: 'Room 12' }, { day: 'Thursday', time: '10:30 – 11:20', room: 'Room 12' }, { day: 'Friday', time: '9:30 – 10:20', room: 'Room 12' }] },
    { subject: 'Science', teacher: profileName, sessions: [{ day: 'Monday', time: '8:30 – 9:20', room: 'Room 12' }, { day: 'Tuesday', time: '11:30 – 12:20', room: 'Lab 2' }, { day: 'Wednesday', time: '10:30 – 11:20', room: 'Room 12' }, { day: 'Friday', time: '8:30 – 9:20', room: 'Lab 2' }] },
    { subject: 'English', teacher: profileName, sessions: [{ day: 'Monday', time: '9:30 – 10:20', room: 'Room 8' }, { day: 'Wednesday', time: '9:30 – 10:20', room: 'Room 8' }, { day: 'Thursday', time: '11:30 – 12:20', room: 'Room 8' }, { day: 'Friday', time: '1:00 – 1:50', room: 'Room 8' }] },
    { subject: 'History', teacher: profileName, sessions: [{ day: 'Tuesday', time: '9:30 – 10:20', room: 'Room 6' }, { day: 'Thursday', time: '8:30 – 9:20', room: 'Room 6' }] },
  ]

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="class-timetable-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="class-timetable-title">{feature.label}</h1><p className="pulse-intro">{feature.description}</p></div><span className="pulse-ai-chip"><CalendarDays aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample schedule</span> Illustrative schedule for Class 10 · Section A. Confirm room and period changes with your school.</div>
    <div className="pulse-metric-grid attendance-metrics" aria-label="Timetable summary"><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Teaching days</span></div><strong className="pulse-metric-value">5</strong><div className="pulse-metric-foot"><span>Monday to Friday</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Subjects</span></div><strong className="pulse-metric-value">4</strong><div className="pulse-metric-foot"><span>Across your class schedule</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Next class</span></div><strong className="pulse-metric-value">Science</strong><div className="pulse-metric-foot"><span>Today · 10:30 AM · Room 12</span></div></article></div>
    <section className="pulse-panel class-timetable-panel" aria-label="Timetable views">
      <div className="class-timetable-tabs" role="tablist" aria-label="Timetable views"><button type="button" role="tab" id="class-schedule-tab" aria-selected={view === 'class'} aria-controls="class-schedule-panel" className={view === 'class' ? 'active' : ''} onClick={() => setView('class')}>Class schedule</button><button type="button" role="tab" id="subject-schedule-tab" aria-selected={view === 'subject'} aria-controls="subject-schedule-panel" className={view === 'subject' ? 'active' : ''} onClick={() => setView('subject')}>Subject-wise schedule</button></div>
      {view === 'class' ? <div id="class-schedule-panel" role="tabpanel" aria-labelledby="class-schedule-tab"><div className="pulse-section-heading"><div><p className="pulse-kicker">WEEK AT A GLANCE</p><h2>Class schedule</h2><p>Your lessons arranged by day, time, and classroom.</p></div></div><div className="class-week-schedule">{week.map(({ day, lessons }) => <article className="class-week-day" key={day}><h3>{day}</h3><div className="class-day-lessons">{lessons.map((lesson) => <div className="class-schedule-lesson" key={`${day}-${lesson.time}`}><time>{lesson.time}</time><div><strong>{lesson.subject}</strong><span>{lesson.room} · Class 10 A</span></div></div>)}</div></article>)}</div></div> : <div id="subject-schedule-panel" role="tabpanel" aria-labelledby="subject-schedule-tab"><div className="pulse-section-heading"><div><p className="pulse-kicker">SUBJECT BREAKDOWN</p><h2>Subject-wise schedule</h2><p>See when and where each subject meets during the week.</p></div></div><div className="class-subject-schedule">{subjectSchedule.map((item) => <article className="class-subject-card" key={item.subject}><div className="class-subject-heading"><h3>{item.subject}</h3><span>{item.sessions.length} sessions this week</span></div><p>Teacher: {item.teacher}</p><ul>{item.sessions.map((session) => <li key={`${item.subject}-${session.day}`}><strong>{session.day}</strong><span>{session.time}</span><span>{session.room}</span></li>)}</ul></article>)}</div></div>}
    </section>
  </section>
}

function ClassTeacherNotifications({ feature, profileTitle, profileName, subfeature }: { feature: DashboardFeature; profileTitle: string; profileName: string; subfeature?: DashboardSubfeature }) {
  const title = subfeature?.label ?? 'Student alerts'
  const alerts = [
    { student: 'Aisha Patel', id: 'STU-1103', type: 'Attendance', detail: 'Attendance is below the 75% class threshold.', date: 'Today · 9:15 AM', tone: 'urgent' },
    { student: 'Ethan Brooks', id: 'STU-1128', type: 'Assignment', detail: 'Two assignments are awaiting submission.', date: 'Today · 8:40 AM', tone: 'attention' },
    { student: 'Sofia Martinez', id: 'STU-1151', type: 'Follow-up', detail: 'Family requested a check-in about recent progress.', date: 'Yesterday', tone: 'attention' },
  ]
  const announcements = [
    { title: 'Science fair project proposals', category: 'Upcoming event', date: 'Nov 29, 2026', isoDate: '2026-11-29', body: 'Please review project ideas with students by Friday. Proposal forms are available from the school office.' },
    { title: 'Parent–teacher meetings', category: 'Schedule update', date: 'Nov 27, 2026', isoDate: '2026-11-27', body: 'Meeting slots open next week. Share the sign-up details with families and note any requested follow-ups.' },
    { title: 'Library schedule this week', category: 'Class update', date: 'Nov 25, 2026', isoDate: '2026-11-25', body: 'Class 10 · Section A has library time on Thursday at 11:30 AM. Please bring student library cards.' },
  ]
  const NotificationsIcon = feature.icon

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="class-notifications-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="class-notifications-title">{title}</h1><p className="pulse-intro">{subfeature?.description ?? feature.description}</p></div><span className="pulse-ai-chip"><NotificationsIcon aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative classroom notifications for Class 10 · Section A.</div>
    {title === 'Student alerts' && <section className="pulse-panel" aria-labelledby="student-alerts-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">STUDENT FOLLOW-UPS</p><h2 id="student-alerts-title">Student alerts</h2><p>Recent items that may need your attention.</p></div><span className="pulse-ai-chip"><BellRing aria-hidden="true" />{alerts.length} active</span></div><div className="class-alert-list">{alerts.map((alert) => <article className="class-alert-card" key={alert.id}><div className={`class-alert-icon ${alert.tone}`}><BellRing aria-hidden="true" /></div><div className="class-alert-content"><div className="class-alert-meta"><span className={`class-roster-status ${alert.tone === 'urgent' ? 'attendance-status-absent' : 'attendance-status-late'}`}>{alert.type}</span><time>{alert.date}</time></div><h3>{alert.student}<small>{alert.id}</small></h3><p>{alert.detail}</p></div></article>)}</div></section>}
    {title === 'Class announcements' && <section className="pulse-panel" aria-labelledby="class-announcements-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">CLASS UPDATES</p><h2 id="class-announcements-title">Class announcements</h2><p>Updates and reminders shared with your class.</p></div></div><div className="academic-note-list">{announcements.map((announcement) => <article className="academic-note-card" key={announcement.title}><div className="academic-note-top"><span className="class-roster-status attendance-status-present">{announcement.category}</span><time dateTime={announcement.isoDate}>{announcement.date}</time></div><h3>{announcement.title}</h3><p>{announcement.body}</p></article>)}</div></section>}
  </section>
}

function ClassTeacherAcademicNotes({ feature, profileTitle, profileName, subfeature }: { feature: DashboardFeature; profileTitle: string; profileName: string; subfeature?: DashboardSubfeature }) {
  const [search, setSearch] = useState('')
  const title = subfeature?.label ?? 'Student remarks'
  const remarks = [
    { student: 'Aisha Patel', id: 'STU-1103', category: 'Needs support', remark: 'Check in on missed assignments and agree on a catch-up plan.', date: 'Nov 28' },
    { student: 'Liam Johnson', id: 'STU-1194', category: 'Progress', remark: 'Contributes thoughtful ideas during class discussions.', date: 'Nov 27' },
    { student: 'Sofia Martinez', id: 'STU-1151', category: 'Achievement', remark: 'Excellent improvement in the latest science project.', date: 'Nov 25' },
    { student: 'Ethan Brooks', id: 'STU-1128', category: 'Follow-up', remark: 'Offer extra practice with fractions during study hall.', date: 'Nov 22' },
  ]
  const visibleRemarks = remarks.filter((remark) => `${remark.student} ${remark.id} ${remark.category} ${remark.remark}`.toLowerCase().includes(search.toLowerCase()))
  const classNotes = [
    { subject: 'Science', title: 'Ecosystems and food webs', date: 'Nov 29, 2026', detail: 'Students mapped a local ecosystem and identified how energy moves through a food web. Revisit decomposers next lesson.' },
    { subject: 'Mathematics', title: 'Fractions: equivalent values', date: 'Nov 27, 2026', detail: 'Used visual fraction models and partner practice. A few students would benefit from another guided example.' },
    { subject: 'English', title: 'Evidence in short stories', date: 'Nov 25, 2026', detail: 'Class practiced supporting interpretations with quotations. Collect the exit tickets before the next discussion.' },
  ]
  const observations = [
    { student: 'Sofia Martinez', tag: 'Strength', text: 'Shows strong curiosity and transfers science concepts to new examples.', date: 'Nov 28' },
    { student: 'Aisha Patel', tag: 'Support', text: 'More consistent assignment completion may help build confidence with current topics.', date: 'Nov 26' },
    { student: 'Liam Johnson', tag: 'Participation', text: 'Peer collaboration has improved; encourage continued participation in group work.', date: 'Nov 24' },
  ]
  const NotesIcon = feature.icon

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="academic-notes-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="academic-notes-title">{title}</h1><p className="pulse-intro">{subfeature?.description ?? feature.description}</p></div><span className="pulse-ai-chip"><NotesIcon aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative academic records for Class 10 · Section A. Confirm student information with your institution.</div>
    {title === 'Student remarks' && <section className="pulse-panel" aria-labelledby="student-remarks-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">INDIVIDUAL FEEDBACK</p><h2 id="student-remarks-title">Student remarks</h2><p>Feedback and follow-up notes for individual students.</p></div><label className="class-roster-search"><Search aria-hidden="true" /><span className="sr-only">Search student remarks</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students or remarks" /></label></div><div className="class-roster-table-wrap"><table className="class-roster-table"><thead><tr><th scope="col">Student</th><th scope="col">Category</th><th scope="col">Remark</th><th scope="col">Date</th></tr></thead><tbody>{visibleRemarks.map((remark) => <tr key={remark.id}><td><strong>{remark.student}</strong><small>{remark.id}</small></td><td><span className="class-roster-status attendance-status-late">{remark.category}</span></td><td>{remark.remark}</td><td>{remark.date}</td></tr>)}{visibleRemarks.length === 0 && <tr><td colSpan={4}>No student remarks match that search.</td></tr>}</tbody></table></div></section>}
    {title === 'Class notes' && <section className="pulse-panel" aria-labelledby="class-notes-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">RECENT LESSONS</p><h2 id="class-notes-title">Class notes</h2><p>Lesson summaries and reminders from recent classes.</p></div></div><div className="academic-note-list">{classNotes.map((note) => <article className="academic-note-card" key={note.title}><div className="academic-note-top"><span className="class-roster-status attendance-status-present">{note.subject}</span><time>{note.date}</time></div><h3>{note.title}</h3><p>{note.detail}</p></article>)}</div></section>}
    {title === 'Academic observations' && <section className="pulse-panel" aria-labelledby="academic-observations-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">LEARNING INSIGHTS</p><h2 id="academic-observations-title">Academic observations</h2><p>Patterns to celebrate and areas to revisit with students.</p></div></div><div className="academic-note-list">{observations.map((observation) => <article className="academic-observation-card" key={observation.student}><div className="academic-note-top"><span className={`class-roster-status ${observation.tag === 'Support' ? 'attendance-status-late' : 'attendance-status-present'}`}>{observation.tag}</span><time>{observation.date}</time></div><h3>{observation.student}</h3><p>{observation.text}</p></article>)}</div></section>}
  </section>
}

function ClassTeacherReports({ feature, profileTitle, profileName, subfeature }: { feature: DashboardFeature; profileTitle: string; profileName: string; subfeature?: DashboardSubfeature }) {
  const title = subfeature?.label ?? 'Weekly report'
  const report = {
    'Weekly report': { period: 'Nov 23–29, 2026', average: 89, comparison: '+3% vs. previous week', total: '142 of 160', points: [{ label: 'Mon', rate: 92 }, { label: 'Tue', rate: 88 }, { label: 'Wed', rate: 83 }, { label: 'Thu', rate: 94 }, { label: 'Fri', rate: 88 }] },
    'Monthly report': { period: 'November 2026', average: 88, comparison: '+2% vs. October', total: '563 of 640', points: [{ label: 'Week 1', rate: 91 }, { label: 'Week 2', rate: 87 }, { label: 'Week 3', rate: 90 }, { label: 'Week 4', rate: 84 }] },
    'Semester report': { period: 'June–November 2026', average: 88, comparison: 'Semester attendance average', total: '2,688 of 3,072', points: [{ label: 'Jun', rate: 94 }, { label: 'Jul', rate: 91 }, { label: 'Aug', rate: 86 }, { label: 'Sep', rate: 88 }, { label: 'Oct', rate: 82 }, { label: 'Nov', rate: 88 }] },
  }[title] ?? { period: 'Nov 23–29, 2026', average: 89, comparison: '+3% vs. previous week', total: '142 of 160', points: [{ label: 'Mon', rate: 92 }, { label: 'Tue', rate: 88 }, { label: 'Wed', rate: 83 }, { label: 'Thu', rate: 94 }, { label: 'Fri', rate: 88 }] }
  const subjects = [{ name: 'Mathematics', rate: 91 }, { name: 'Science', rate: 88 }, { name: 'English', rate: 85 }, { name: 'History', rate: 89 }]
  const ReportIcon = feature.icon

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="class-report-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="class-report-title">{title}</h1><p className="pulse-intro">{subfeature?.description ?? feature.description}</p></div><span className="pulse-ai-chip"><ReportIcon aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative class attendance report for Class 10 · Section A.</div>
    <section className="pulse-metric-grid attendance-metrics" aria-label={`${title} summary`}><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Attendance average</span></div><strong className="pulse-metric-value">{report.average}%</strong><div className="pulse-metric-foot"><span>{report.comparison}</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Students</span></div><strong className="pulse-metric-value">32</strong><div className="pulse-metric-foot"><span>Enrolled in this class</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Sessions attended</span></div><strong className="pulse-metric-value">{report.total}</strong><div className="pulse-metric-foot"><span>{report.period}</span></div></article></section>
    <section className="pulse-panel" aria-labelledby="report-trend-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">{report.period.toUpperCase()}</p><h2 id="report-trend-title">Attendance trend</h2><p>Class attendance recorded for each period.</p></div></div><div className="attendance-history-list" aria-label={`${title} attendance trend`}>{report.points.map((point) => <article className="attendance-history-row" key={point.label}><span>{point.label}</span><div className="subject-attendance-track" role="progressbar" aria-label={`${point.label} attendance`} aria-valuenow={point.rate} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${point.rate}%` }} /></div><strong>{point.rate}%</strong></article>)}</div></section>
    {title === 'Semester report' && <section className="pulse-panel" aria-labelledby="semester-subjects-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">SUBJECT BREAKDOWN</p><h2 id="semester-subjects-title">Attendance by subject</h2><p>Semester attendance average across the class timetable.</p></div></div><div className="subject-attendance-list">{subjects.map((subject) => <article className="subject-attendance-row" key={subject.name}><div className="subject-attendance-heading"><strong>{subject.name}</strong><span>{subject.rate}%</span></div><div className="subject-attendance-track" role="progressbar" aria-label={`${subject.name} semester attendance`} aria-valuenow={subject.rate} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${subject.rate}%` }} /></div></article>)}</div></section>}
  </section>
}

const shortageStudents = [
  { name: 'Aisha Patel', id: 'STU-1103', attendance: 68, attended: 17, scheduled: 25, missed: 8, lastAbsent: 'Nov 27', followUp: 'Family contacted' },
  { name: 'Sofia Martinez', id: 'STU-1151', attendance: 72, attended: 18, scheduled: 25, missed: 7, lastAbsent: 'Nov 28', followUp: 'Call requested' },
  { name: 'Liam Johnson', id: 'STU-1194', attendance: 64, attended: 16, scheduled: 25, missed: 9, lastAbsent: 'Nov 29', followUp: 'No response' },
  { name: 'Olivia Davis', id: 'STU-1208', attendance: 74, attended: 19, scheduled: 25, missed: 6, lastAbsent: 'Nov 26', followUp: 'Meeting planned' },
  { name: 'Ethan Brooks', id: 'STU-1128', attendance: 70, attended: 17, scheduled: 24, missed: 7, lastAbsent: 'Nov 25', followUp: 'Review needed' },
]

function ClassTeacherShortage({ feature, profileTitle, profileName, subfeature }: { feature: DashboardFeature; profileTitle: string; profileName: string; subfeature?: DashboardSubfeature }) {
  const [search, setSearch] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState(shortageStudents[0].id)
  const title = subfeature?.label ?? 'Below threshold'
  const filteredStudents = shortageStudents.filter((student) => `${student.name} ${student.id} ${student.followUp}`.toLowerCase().includes(search.toLowerCase()))
  const selectedStudent = shortageStudents.find((student) => student.id === selectedStudentId) ?? shortageStudents[0]
  const history = [
    { month: 'Jun', rate: 94 }, { month: 'Jul', rate: 91 }, { month: 'Aug', rate: 86 },
    { month: 'Sep', rate: 78 }, { month: 'Oct', rate: 72 }, { month: 'Nov', rate: selectedStudent.attendance },
  ]

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="shortage-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="shortage-title">{title}</h1><p className="pulse-intro">{subfeature?.description ?? feature.description}</p></div><span className="pulse-ai-chip"><Clock3 aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative attendance records for Class 10 · Section A. The shortage threshold is 75%.</div>
    {title === 'Below threshold' && <>
      <section className="pulse-metric-grid attendance-metrics" aria-label="Attendance shortage summary"><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Below threshold</span></div><strong className="pulse-metric-value">5</strong><div className="pulse-metric-foot"><span>of 32 students</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Threshold</span></div><strong className="pulse-metric-value">75%</strong><div className="pulse-metric-foot"><span>Minimum class attendance</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Sessions missed</span></div><strong className="pulse-metric-value">37</strong><div className="pulse-metric-foot"><span>Across flagged students</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Follow-ups due</span></div><strong className="pulse-metric-value">3</strong><div className="pulse-metric-foot"><span>Need teacher review</span></div></article></section>
      <section className="pulse-panel" aria-labelledby="threshold-list-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">ATTENDANCE ALERTS</p><h2 id="threshold-list-title">Students below 75%</h2><p>Prioritize students with the lowest current-term attendance.</p></div></div><div className="shortage-alert-list">{shortageStudents.slice().sort((a, b) => a.attendance - b.attendance).map((student) => <article className="shortage-alert-row" key={student.id}><div><strong>{student.name}</strong><span>{student.id} · {student.missed} sessions missed</span></div><div className="shortage-alert-rate"><strong>{student.attendance}%</strong><span>{student.followUp}</span></div></article>)}</div></section>
    </>}
    {title === 'Shortage list' && <section className="pulse-panel" aria-labelledby="shortage-list-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">CLASS 10 · SECTION A</p><h2 id="shortage-list-title">Attendance shortage list</h2><p>Students below 75% with missed sessions and follow-up status.</p></div><label className="class-roster-search"><Search aria-hidden="true" /><span className="sr-only">Search shortage list</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students or status" /></label></div><div className="class-roster-table-wrap"><table className="class-roster-table"><thead><tr><th scope="col">Student</th><th scope="col">Attendance</th><th scope="col">Sessions missed</th><th scope="col">Last absent</th><th scope="col">Follow-up</th></tr></thead><tbody>{filteredStudents.map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small>{student.id}</small></td><td><span className="class-roster-status attendance-status-absent">{student.attendance}%</span></td><td>{student.missed}</td><td>{student.lastAbsent}</td><td>{student.followUp}</td></tr>)}{filteredStudents.length === 0 && <tr><td colSpan={5}>No students match that search.</td></tr>}</tbody></table></div></section>}
    {title === 'Student attendance history' && <section className="pulse-panel" aria-labelledby="attendance-history-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">INDIVIDUAL RECORD</p><h2 id="attendance-history-title">Student attendance history</h2><p>Monthly attendance trend for the current term.</p></div><label className="class-profile-picker history-student-picker" htmlFor="history-student">Select student<select id="history-student" value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)}>{shortageStudents.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></label></div><div className="history-student-summary"><div><span>Selected student</span><strong>{selectedStudent.name}</strong><small>{selectedStudent.id} · {selectedStudent.attended} of {selectedStudent.scheduled} sessions attended</small></div><strong className="history-current-rate">{selectedStudent.attendance}%<small>Current attendance</small></strong></div><div className="attendance-history-list" aria-label={`${selectedStudent.name} monthly attendance history`}>{history.map((item) => <article className="attendance-history-row" key={item.month}><span>{item.month}</span><div className="subject-attendance-track" role="progressbar" aria-label={`${item.month} attendance`} aria-valuenow={item.rate} aria-valuemin={0} aria-valuemax={100}><span className={item.rate < 75 ? 'below-threshold-track' : ''} style={{ width: `${item.rate}%` }} /></div><strong>{item.rate}%</strong></article>)}</div></section>}
  </section>
}

const facultyClasses = [
  { code: '10-B', name: 'Mathematics', grade: 'Grade 10', students: 32, room: 'Room 204', schedule: 'Tue, Thu · 10:30 AM' },
  { code: '11-A', name: 'Physics', grade: 'Grade 11', students: 30, room: 'Science Lab 2', schedule: 'Mon, Wed · 1:00 PM' },
  { code: '12-C', name: 'Chemistry', grade: 'Grade 12', students: 34, room: 'Science Lab 1', schedule: 'Tue, Fri · 9:00 AM' },
  { code: '10-A', name: 'English', grade: 'Grade 10', students: 32, room: 'Room 108', schedule: 'Mon, Fri · 11:15 AM' },
]

const facultyStudents = [
  { name: 'Maya Chen', id: 'STU-1042', email: 'maya.chen@student.edu', classCode: '10-B', attendance: '96%', status: 'On track' },
  { name: 'Noah Williams', id: 'STU-1087', email: 'noah.williams@student.edu', classCode: '10-B', attendance: '88%', status: 'On track' },
  { name: 'Aisha Patel', id: 'STU-1103', email: 'aisha.patel@student.edu', classCode: '10-A', attendance: '72%', status: 'Follow up' },
  { name: 'Ethan Brooks', id: 'STU-1128', email: 'ethan.brooks@student.edu', classCode: '11-A', attendance: '94%', status: 'On track' },
  { name: 'Sofia Martinez', id: 'STU-1151', email: 'sofia.martinez@student.edu', classCode: '12-C', attendance: '81%', status: 'On track' },
  { name: 'Liam Johnson', id: 'STU-1194', email: 'liam.johnson@student.edu', classCode: '10-B', attendance: '90%', status: 'On track' },
  { name: 'Olivia Davis', id: 'STU-1208', email: 'olivia.davis@student.edu', classCode: '10-A', attendance: '93%', status: 'On track' },
  { name: 'Marcus Reed', id: 'STU-1216', email: 'marcus.reed@student.edu', classCode: '11-A', attendance: '86%', status: 'On track' },
  { name: 'Ella Thompson', id: 'STU-1231', email: 'ella.thompson@student.edu', classCode: '12-C', attendance: '91%', status: 'On track' },
]

function FacultyMyClasses({ profileName }: { profileName: string }) {
  const [activeView, setActiveView] = useState<'Class list' | 'Subject allocation' | 'Student list'>('Class list')
  const [selectedClass, setSelectedClass] = useState(facultyClasses[0].code)
  const [search, setSearch] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const selectedClassData = facultyClasses.find((classItem) => classItem.code === selectedClass) ?? facultyClasses[0]
  const visibleStudents = facultyStudents.filter((student) => student.classCode === selectedClass && `${student.name} ${student.id} ${student.email}`.toLowerCase().includes(search.toLowerCase()))
  const selectedStudent = visibleStudents.find((student) => student.id === selectedStudentId)
  const views = ['Class list', 'Subject allocation', 'Student list'] as const

  return <section className="pulse-overview dashboard-feature-view faculty-my-classes" aria-labelledby="faculty-my-classes-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p><h1 id="faculty-my-classes-title">My Classes</h1><p className="pulse-intro">Review assigned classes, subject allocations, and student rosters.</p></div><span className="pulse-ai-chip"><BookOpen aria-hidden="true" />{profileName}</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative assignments and student records. Confirm official details with your institution.</div>
    <div className="faculty-class-tabs" role="tablist" aria-label="My Classes views">{views.map((view) => <button key={view} id={`faculty-view-${view.toLowerCase().replaceAll(' ', '-')}`} type="button" role="tab" aria-selected={activeView === view} aria-controls="faculty-my-classes-panel" className={activeView === view ? 'active' : ''} onClick={() => setActiveView(view)}>{view}</button>)}</div>
    <section className="pulse-panel faculty-classes-panel" id="faculty-my-classes-panel" role="tabpanel" aria-labelledby={`faculty-view-${activeView.toLowerCase().replaceAll(' ', '-')}`}>
      <div className="pulse-section-heading"><div><p className="pulse-kicker">CURRENT TERM · 2026–27</p><h2>{activeView}</h2><p>{activeView === 'Class list' ? 'Your teaching assignments and upcoming sessions.' : activeView === 'Subject allocation' ? 'Subjects assigned to you and their linked sections.' : 'Search the student roster for a selected class.'}</p></div>{activeView !== 'Class list' && <label className="faculty-class-filter">Class<select aria-label="Choose class" value={selectedClass} onChange={(event) => { setSelectedClass(event.target.value); setSelectedStudentId(null); setSearch('') }}>{facultyClasses.map((classItem) => <option key={classItem.code} value={classItem.code}>{classItem.code} · {classItem.name}</option>)}</select></label>}</div>
      {activeView === 'Class list' && <div className="faculty-my-class-list">{facultyClasses.map((classItem) => <button className={`faculty-my-class-row ${selectedClass === classItem.code ? 'selected' : ''}`} key={classItem.code} type="button" aria-pressed={selectedClass === classItem.code} onClick={() => { setSelectedClass(classItem.code); setActiveView('Student list'); setSelectedStudentId(null); setSearch('') }}><span className="faculty-my-class-icon"><BookOpen aria-hidden="true" /></span><span className="faculty-my-class-copy"><strong>{classItem.name} <span>{classItem.code}</span></strong><small>{classItem.grade} · {classItem.students} students · {classItem.schedule}</small></span><span className="faculty-my-class-room">{classItem.room}<small>View roster</small></span><ChevronRight aria-hidden="true" /></button>)}</div>}
      {activeView === 'Subject allocation' && <div className="class-roster-table-wrap"><table className="class-roster-table faculty-allocation-table"><thead><tr><th scope="col">Subject</th><th scope="col">Class / section</th><th scope="col">Students</th><th scope="col">Schedule</th><th scope="col">Room</th></tr></thead><tbody>{facultyClasses.map((classItem) => <tr key={classItem.code}><td><strong>{classItem.name}</strong></td><td>{classItem.code} · {classItem.grade}</td><td>{classItem.students}</td><td>{classItem.schedule}</td><td>{classItem.room}</td></tr>)}</tbody></table></div>}
      {activeView === 'Student list' && <><div className="pulse-section-heading faculty-roster-heading"><div><p className="pulse-kicker">{selectedClassData.grade.toUpperCase()} · SECTION {selectedClassData.code.split('-')[1]}</p><h3>{selectedClassData.name} · {selectedClassData.code}</h3></div><label className="class-roster-search"><Search aria-hidden="true" /><span className="sr-only">Search students</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or student ID" /></label></div><div className="class-roster-table-wrap"><table className="class-roster-table"><thead><tr><th scope="col">Student</th><th scope="col">Student ID</th><th scope="col">Attendance</th><th scope="col">Status</th></tr></thead><tbody>{visibleStudents.map((student) => <tr key={student.id} tabIndex={0} aria-selected={selectedStudentId === student.id} onClick={() => setSelectedStudentId(student.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedStudentId(student.id) } }}><td><strong>{student.name}</strong><small>{student.email}</small></td><td>{student.id}</td><td>{student.attendance}</td><td><span className={`class-roster-status ${student.status === 'Follow up' ? 'needs-follow-up' : ''}`}>{student.status}</span></td></tr>)}{visibleStudents.length === 0 && <tr><td colSpan={4}>No students match this class and search.</td></tr>}</tbody></table></div>{selectedStudent && <div className="faculty-student-selection" role="status"><UserRound aria-hidden="true" /><span><strong>{selectedStudent.name}</strong><small>{selectedStudent.id} · {selectedStudent.email} · {selectedStudent.status}</small></span></div>}</>}
    </section>
  </section>
}

function FacultyAcademicNotes({ profileTitle, profileName, assignments, notes, useLiveData }: { profileTitle: string; profileName: string; assignments: ERPWorkspaceData['teachingAssignments']; notes: ERPWorkspaceData['notes']; useLiveData: boolean }) {
  const router = useRouter()
  const [kind, setKind] = useState<'note' | 'remark'>('note')
  const [visibility, setVisibility] = useState<'private' | 'class'>('class')
  const [notice, setNotice] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const selectedVisibility = kind === 'remark' ? 'class' : visibility
    const classSubjectId = String(form.get('classSubjectId') ?? '')
    if (selectedVisibility === 'class' && !classSubjectId) {
      setNotice('Choose an assigned class and subject before sharing this item.')
      return
    }

    setIsSaving(true)
    setNotice('')
    try {
      const title = String(form.get('title') ?? '').trim()
      await createAcademicNote({
        title: kind === 'remark' ? `Class remark: ${title}` : title,
        body: String(form.get('body') ?? ''),
        visibility: selectedVisibility,
        classSubjectId: classSubjectId || undefined,
      })
      formElement.reset()
      setNotice(kind === 'remark' ? 'Class remark saved and shared with the selected class.' : selectedVisibility === 'class' ? 'Note saved and shared with the selected class.' : 'Private note saved.')
      router.refresh()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The note could not be saved. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const assignmentNames = new Map(assignments.map((assignment) => [assignment.id, `${assignment.className} · ${assignment.subjectName}`]))

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="faculty-academic-notes-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="faculty-academic-notes-title">Academic Notes</h1><p className="pulse-intro">Create teaching notes, share updates with a class, and record class remarks.</p></div><span className="pulse-ai-chip"><BookOpen aria-hidden="true" />{profileName}</span></header>
    {!useLiveData ? <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sign-in required</span> Sign in with an active faculty account to add notes, share class updates, and save remarks.</div> : <>
      <section className="pulse-panel" aria-labelledby="faculty-note-compose-title">
        <div className="pulse-section-heading"><div><p className="pulse-kicker">ADD NOTES</p><h2 id="faculty-note-compose-title">New academic note</h2><p>Private notes stay in your workspace; shared notes are visible to students in the selected class.</p></div></div>
        <form className="faculty-academic-note-form" onSubmit={saveNote}>
          <div className="faculty-manual-schedule-fields">
            <label>Entry type<select value={kind} onChange={(event) => { const nextKind = event.target.value as 'note' | 'remark'; setKind(nextKind); if (nextKind === 'remark') setVisibility('class'); setNotice('') }}><option value="note">Academic note</option><option value="remark">Class remark</option></select></label>
            <label>Sharing<select value={kind === 'remark' ? 'class' : visibility} disabled={kind === 'remark'} onChange={(event) => setVisibility(event.target.value as 'private' | 'class')}><option value="private">Keep private</option><option value="class">Share with class</option></select></label>
            <label>Class and subject<select name="classSubjectId" required={kind === 'remark' || visibility === 'class'} defaultValue=""><option value="" disabled>Select an assigned class</option>{assignments.map((assignment) => <option value={assignment.id} key={assignment.id}>{assignment.className} · {assignment.subjectName}</option>)}</select></label>
            <label>Title<input name="title" required minLength={2} maxLength={kind === 'remark' ? 165 : 180} placeholder={kind === 'remark' ? 'e.g. Participation follow-up' : 'e.g. Lesson summary'} /></label>
          </div>
          <label className="faculty-academic-note-body">Note details<textarea name="body" required maxLength={12000} rows={4} placeholder="Write the lesson summary, reminder, or class remark…" /></label>
          <div className="student-save-row"><p role="status" aria-live="polite">{notice}</p><button className="pulse-primary-link" type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : kind === 'remark' ? 'Save class remark' : visibility === 'class' ? 'Share note' : 'Add private note'}</button></div>
          {assignments.length === 0 && <p role="note">No teaching assignments are connected to this faculty account yet.</p>}
        </form>
      </section>
      <section className="pulse-panel" aria-labelledby="faculty-saved-notes-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">SAVED RECORDS</p><h2 id="faculty-saved-notes-title">Your academic notes</h2><p>Notes and remarks you created, plus class notes shared with your assignments.</p></div><span className="pulse-ai-chip">{notes.length} saved</span></div>
        {notes.length ? <div className="academic-note-list">{notes.map((note) => <article className="academic-note-card" key={note.id}><div className="academic-note-top"><span className="class-roster-status attendance-status-present">{note.title.startsWith('Class remark:') ? 'Class remark' : note.visibility === 'private' ? 'Private note' : 'Shared with class'}</span><time dateTime={new Date(note.createdAt).toISOString()}>{new Date(note.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</time></div><h3>{note.title.replace(/^Class remark: /, '')}</h3><p>{note.body}</p><small>{note.classSubjectId ? assignmentNames.get(note.classSubjectId) ?? 'Assigned class subject' : 'Personal workspace'}</small></article>)}</div> : <p role="status">No academic notes yet. Add one above to get started.</p>}
      </section>
    </>}
  </section>
}

function FacultyTimetable({ profileTitle, profileName, entries, teachingAssignments, useLiveData }: { profileTitle: string; profileName: string; entries: ERPWorkspaceData['timetable']; teachingAssignments: ERPWorkspaceData['teachingAssignments']; useLiveData: boolean }) {
  const [view, setView] = useState<'daily' | 'weekly'>('daily')
  const [saving, setSaving] = useState(false)
  const [formMessage, setFormMessage] = useState('')
  const router = useRouter()
  const sampleEntries: ERPWorkspaceData['timetable'] = [
    { id: 'sample-mon-1', dayOfWeek: 1, startsAt: '08:30', endsAt: '09:20', room: 'Room 204', className: 'Grade 10 · Section A', subjectName: 'Mathematics' },
    { id: 'sample-mon-2', dayOfWeek: 1, startsAt: '13:00', endsAt: '13:50', room: 'Science Lab 2', className: 'Grade 11 · Section B', subjectName: 'Physics' },
    { id: 'sample-tue-1', dayOfWeek: 2, startsAt: '09:30', endsAt: '10:20', room: 'Room 118', className: 'Grade 9 · Section C', subjectName: 'Biology' },
    { id: 'sample-tue-2', dayOfWeek: 2, startsAt: '11:15', endsAt: '12:05', room: 'Room 102', className: 'Grade 8 · Section A', subjectName: 'English' },
    { id: 'sample-wed-1', dayOfWeek: 3, startsAt: '10:30', endsAt: '11:20', room: 'Room 204', className: 'Grade 10 · Section A', subjectName: 'Mathematics' },
    { id: 'sample-thu-1', dayOfWeek: 4, startsAt: '13:00', endsAt: '13:50', room: 'Science Lab 2', className: 'Grade 11 · Section B', subjectName: 'Physics' },
    { id: 'sample-fri-1', dayOfWeek: 5, startsAt: '09:30', endsAt: '10:20', room: 'Room 118', className: 'Grade 9 · Section C', subjectName: 'Biology' },
    { id: 'sample-sat-1', dayOfWeek: 6, startsAt: '10:30', endsAt: '11:20', room: 'Room 102', className: 'Grade 8 · Section A', subjectName: 'English' },
  ]
  const scheduleEntries = entries.length || useLiveData ? entries : sampleEntries
  const weekdays = [
    { number: 1, name: 'Monday' },
    { number: 2, name: 'Tuesday' },
    { number: 3, name: 'Wednesday' },
    { number: 4, name: 'Thursday' },
    { number: 5, name: 'Friday' },
    { number: 6, name: 'Saturday' },
    { number: 7, name: 'Sunday' },
  ]
  const today = new Date()
  const todayNumber = today.getDay() === 0 ? 7 : today.getDay()
  const todayName = weekdays.find((day) => day.number === todayNumber)?.name ?? 'Today'
  const todayEntries = scheduleEntries.filter((entry) => entry.dayOfWeek === todayNumber).sort((a, b) => a.startsAt.localeCompare(b.startsAt))

  async function handleAddSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormMessage('')
    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      await createFacultyTimetableEntry({
        classSubjectId: String(formData.get('classSubjectId') ?? ''),
        dayOfWeek: Number(formData.get('dayOfWeek')),
        startsAt: String(formData.get('startsAt') ?? ''),
        endsAt: String(formData.get('endsAt') ?? ''),
        room: String(formData.get('room') ?? ''),
      })
      form.reset()
      setFormMessage('Schedule entry added.')
      router.refresh()
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : 'Could not add this schedule entry.')
    } finally {
      setSaving(false)
    }
  }

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="faculty-timetable-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="faculty-timetable-title">Timetable</h1><p className="pulse-intro">Review your daily teaching sessions and full weekly schedule.</p></div><span className="pulse-ai-chip"><CalendarDays aria-hidden="true" />{profileName}</span></header>
    {!useLiveData && <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample schedule</span> Preview sessions illustrate the daily and weekly timetable views.</div>}
    <section className="pulse-panel class-timetable-panel" aria-label="Faculty timetable">
      <div className="class-timetable-tabs" role="tablist" aria-label="Schedule views">
        <button type="button" role="tab" id="faculty-daily-tab" aria-selected={view === 'daily'} aria-controls="faculty-schedule-panel" className={view === 'daily' ? 'active' : ''} onClick={() => setView('daily')}>Daily schedule</button>
        <button type="button" role="tab" id="faculty-weekly-tab" aria-selected={view === 'weekly'} aria-controls="faculty-schedule-panel" className={view === 'weekly' ? 'active' : ''} onClick={() => setView('weekly')}>Weekly schedule</button>
      </div>
      {useLiveData && <form className="faculty-manual-schedule" onSubmit={handleAddSchedule}>
        <div className="faculty-manual-schedule-heading"><div><p className="pulse-kicker">MANUAL ENTRY</p><h2>Add a class to your timetable</h2><p>Choose one of your assigned subjects. It will appear in your daily and weekly schedule.</p></div></div>
        {teachingAssignments.length ? <div className="faculty-manual-schedule-fields">
          <label>Class and subject<select name="classSubjectId" required defaultValue=""><option value="" disabled>Select an assigned class</option>{teachingAssignments.map((assignment) => <option value={assignment.id} key={assignment.id}>{assignment.className} · {assignment.subjectName}</option>)}</select></label>
          <label>Day<select name="dayOfWeek" defaultValue={String(todayNumber)}>{weekdays.map((day) => <option key={day.number} value={day.number}>{day.name}</option>)}</select></label>
          <label>Start time<input name="startsAt" type="time" required /></label>
          <label>End time<input name="endsAt" type="time" required /></label>
          <label>Room<input name="room" type="text" maxLength={100} placeholder="e.g. Room 204" /></label>
          <button className="pulse-primary-link" type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add to schedule'}</button>
        </div> : <p className="faculty-manual-schedule-empty">No assigned class subjects are linked to this faculty account yet. Ask your HOD to assign a class and subject first.</p>}
        {formMessage && <p className="faculty-manual-schedule-message" role="status">{formMessage}</p>}
      </form>}
      <div id="faculty-schedule-panel" role="tabpanel" aria-labelledby={view === 'daily' ? 'faculty-daily-tab' : 'faculty-weekly-tab'}>
        {view === 'daily' ? <>
          <div className="pulse-section-heading"><div><p className="pulse-kicker">{today.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p><h2>{todayName}&apos;s schedule</h2><p>Your classes, times, and rooms for today.</p></div><span className="pulse-ai-chip">{todayEntries.length} {todayEntries.length === 1 ? 'session' : 'sessions'}</span></div>
          {todayEntries.length ? <div className="class-week-schedule"><article className="class-week-day"><h3>{todayName}</h3><div className="class-day-lessons">{todayEntries.map((entry) => <div className="class-schedule-lesson" key={entry.id}><time>{entry.startsAt.slice(0, 5)} – {entry.endsAt.slice(0, 5)}</time><div><strong>{entry.subjectName}</strong><span>{entry.room || 'Room not assigned'} · {entry.className}</span></div></div>)}</div></article></div> : <div className="pulse-match-callout" role="status"><Clock3 aria-hidden="true" /><span><strong>No sessions scheduled today</strong><small>No timetable entries match {todayName} yet. Check the weekly schedule, or add an assigned class using the manual entry form above.</small></span></div>}
        </> : <>
          <div className="pulse-section-heading"><div><p className="pulse-kicker">MONDAY – SUNDAY</p><h2>Weekly schedule</h2><p>All teaching sessions arranged by day and start time.</p></div><span className="pulse-ai-chip">{scheduleEntries.length} {scheduleEntries.length === 1 ? 'session' : 'sessions'} this week</span></div>
          {scheduleEntries.length ? <div className="class-week-schedule">{weekdays.map((day) => {
            const dayEntries = scheduleEntries.filter((entry) => entry.dayOfWeek === day.number).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
            if (!dayEntries.length) return null
            return <article className="class-week-day" key={day.number}><h3>{day.name}</h3><div className="class-day-lessons">{dayEntries.map((entry) => <div className="class-schedule-lesson" key={entry.id}><time>{entry.startsAt.slice(0, 5)} – {entry.endsAt.slice(0, 5)}</time><div><strong>{entry.subjectName}</strong><span>{entry.room || 'Room not assigned'} · {entry.className}</span></div></div>)}</div></article>
          })}</div> : <div className="pulse-match-callout" role="status"><CalendarDays aria-hidden="true" /><span><strong>No timetable entries yet</strong><small>Your teaching schedule will appear here once sessions have been added.</small></span></div>}
        </>}
      </div>
    </section>
  </section>
}

function DashboardFeatureView({ profileId, profileTitle, profileName, feature, subfeature, onSelectSubfeature, onDonorNameChange, useLiveData, timetable, teachingAssignments, notes }: { profileId: DashboardProfileId; profileTitle: string; profileName: string; feature: DashboardFeature; subfeature?: DashboardSubfeature; onSelectSubfeature: (label: string) => void; onDonorNameChange: (name: string) => void; useLiveData: boolean; timetable: ERPWorkspaceData['timetable']; teachingAssignments: ERPWorkspaceData['teachingAssignments']; notes: ERPWorkspaceData['notes'] }) {
  if (profileId === 'hospital' && feature.label === 'Academic Notes') return <FacultyAcademicNotes profileTitle={profileTitle} profileName={profileName} assignments={teachingAssignments} notes={notes} useLiveData={useLiveData} />
  if (profileId === 'hospital' && feature.label === 'Timetable') return <FacultyTimetable profileTitle={profileTitle} profileName={profileName} entries={timetable} teachingAssignments={teachingAssignments} useLiveData={useLiveData} />
  if (useLiveData && profileId === 'donor' && feature.label === 'My Attendance') return <StudentAttendanceRecords />
  if (profileId === 'donor') return <StudentDashboardView section={feature.label} name={profileName} onNameChange={onDonorNameChange} />
  if (profileId === 'hod' && feature.label === 'Manual Data Entry') {
    if (useLiveData) return <HodManualDataEntry />
    return <section className="pulse-overview dashboard-feature-view" aria-labelledby="hod-entry-preview-title">
      <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />DEPARTMENT ADMINISTRATION</p><h1 id="hod-entry-preview-title">Manual data entry</h1><p className="pulse-intro">Manage department profiles, classes, subject allocations, attendance, and staff time.</p></div></header>
      <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sign-in required</span> Live record changes are available to authenticated HOD accounts assigned to a department.</div>
      <section className="pulse-panel" aria-labelledby="hod-entry-signin-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">LIVE DEPARTMENT RECORDS</p><h2 id="hod-entry-signin-title">Sign in to manage records</h2><p>After signing in as an HOD, use the secure forms to link existing accounts, add classes and subjects, assign faculty, enroll students, and record attendance.</p></div></div><a className="pulse-primary-link" href="/sign-in">Sign in to continue</a></section>
    </section>
  }
  if (useLiveData && profileId === 'bloodBank' && feature.label === 'Attendance Monitoring') return <FacultyManualAttendance activeSection="Attendance" onNavigate={() => undefined} showTabs={false} />
  if (profileId === 'hod' && feature.label === 'Student Management') return <HodStudentManagement />
  if (profileId === 'hod' && feature.label === 'Faculty Management') return <HodFacultyManagement />
  if (profileId === 'hod' && feature.label === 'Class Management') return <HodClassManagement />
  if (profileId === 'hod' && feature.label === 'Timetable') return <HodTimetableManagement />
  if (profileId === 'hod' && feature.label === 'Attendance Monitoring') return <HodAttendanceMonitoring />
  if (profileId === 'hod' && feature.label === 'Shortage Management') return <HodShortageManagement />
  if (profileId === 'hod' && feature.label === 'Reports') return <HodReports />
  if (profileId === 'hod' && feature.label === 'Academic Notes') return <HodAcademicNotes />
  if (profileId === 'hod' && feature.label === 'User Management & Settings') return <HodUserManagement />
  if (profileId === 'bloodBank' && feature.label === 'Timetable') return <ClassTeacherTimetable feature={feature} profileTitle={profileTitle} profileName={profileName} />
  if (profileId === 'bloodBank' && feature.children?.length) {
    const selectedView = subfeature ?? feature.children[0]
    const ParentFeatureIcon = feature.icon
    const teacherContent = feature.label === 'Attendance Monitoring'
      ? <ClassTeacherAttendance feature={feature} profileTitle={profileTitle} profileName={profileName} subfeature={selectedView} />
      : feature.label === 'Reports'
        ? <ClassTeacherReports feature={feature} profileTitle={profileTitle} profileName={profileName} subfeature={selectedView} />
        : feature.label === 'Academic Notes'
          ? <ClassTeacherAcademicNotes feature={feature} profileTitle={profileTitle} profileName={profileName} subfeature={selectedView} />
          : feature.label === 'Notifications'
            ? <ClassTeacherNotifications feature={feature} profileTitle={profileTitle} profileName={profileName} subfeature={selectedView} />
            : feature.label === 'Attendance Shortage'
              ? <ClassTeacherShortage feature={feature} profileTitle={profileTitle} profileName={profileName} subfeature={selectedView} />
              : feature.label === 'My Class'
                ? <ClassTeacherMyClass feature={feature} profileTitle={profileTitle} profileName={profileName} subfeature={selectedView} />
                : null

    return <section className="pulse-overview dashboard-feature-view class-teacher-parent-view" aria-labelledby="class-teacher-feature-title">
      <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{profileTitle.toUpperCase()}</p><h1 id="class-teacher-feature-title">{feature.label}</h1><p className="pulse-intro">{feature.description}</p></div><span className="pulse-ai-chip"><ParentFeatureIcon aria-hidden="true" />{profileName}</span></header>
      <div className="class-teacher-view-tabs" role="tablist" aria-label={`${feature.label} views`}>{feature.children.map((child) => <button key={child.label} type="button" role="tab" aria-selected={selectedView.label === child.label} className={selectedView.label === child.label ? 'active' : ''} onClick={() => onSelectSubfeature(child.label)}>{child.label}</button>)}</div>
      <div className="class-teacher-feature-content">{teacherContent}</div>
    </section>
  }
  const FeatureIcon = feature.icon
  const title = subfeature?.label ?? feature.label
  const description = subfeature?.description ?? feature.description
  const [selectedGuidance, setSelectedGuidance] = useState(feature.guidance?.[0]?.label ?? '')
  const [reviewedGuidance, setReviewedGuidance] = useState<string[]>([])
  const activeGuidance = feature.guidance?.find((item) => item.label === selectedGuidance)

  return (
    <section className="pulse-overview dashboard-feature-view" aria-labelledby="dashboard-feature-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" /> {profileTitle.toUpperCase()}</p>
          <h1 id="dashboard-feature-title">{title}</h1>
          <p className="pulse-intro">{description}</p>
        </div>
        <span className="pulse-ai-chip"><FeatureIcon aria-hidden="true" /> {profileName}</span>
      </header>
      <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative workspace information. Confirm attendance and academic details with your institution.</div>
      {!subfeature && <section className="pulse-metric-grid" aria-label={`${feature.label} summary`}>
        {feature.cards.map((card) => (
          <article className="pulse-metric-card" key={card.label}>
            <div className="pulse-metric-top"><span>{card.label}</span><span className="pulse-metric-icon red"><FeatureIcon aria-hidden="true" /></span></div>
            <strong className="pulse-metric-value">{card.value}</strong>
            <div className="pulse-metric-foot"><span>{card.note}</span></div>
          </article>
        ))}
      </section>}
      <section className="pulse-panel" aria-labelledby="feature-guidance-title">
        <div className="pulse-section-heading"><div><p className="pulse-kicker">{subfeature ? feature.label.toUpperCase() : 'WORKSPACE GUIDE'}</p><h2 id="feature-guidance-title">{subfeature ? title : 'Next steps'}</h2><p>{subfeature ? description : 'Use this section to review the latest information and coordinate with your organization.'}</p></div></div>
        {feature.guidance?.length ? <>
          <div className="pulse-metric-grid" aria-label={`${feature.label} included features`}>
            {feature.guidance.map((item) => profileId === 'hospital' ? <button className="pulse-metric-card" type="button" key={item.label} aria-pressed={selectedGuidance === item.label} onClick={() => setSelectedGuidance(item.label)}>
              <span className="pulse-metric-top"><span>{feature.label}</span><span className="pulse-metric-icon red"><FeatureIcon aria-hidden="true" /></span></span>
              <strong className="pulse-metric-value">{item.label}</strong>
              <span className="pulse-metric-foot"><span>{item.description}</span></span>
            </button> : <article className="pulse-metric-card" key={item.label}>
              <div className="pulse-metric-top"><span>{feature.label}</span><span className="pulse-metric-icon red"><FeatureIcon aria-hidden="true" /></span></div>
              <strong className="pulse-metric-value">{item.label}</strong>
              <div className="pulse-metric-foot"><span>{item.description}</span></div>
            </article>)}
          </div>
          {profileId === 'hospital' && activeGuidance && <div className="pulse-match-callout" aria-live="polite"><FeatureIcon aria-hidden="true" /><span><strong>{activeGuidance.label}</strong><small>{activeGuidance.description} Sample dashboard actions are local to this session; attendance marking is available from the Attendance section when signed in.</small></span><button type="button" className="text-button" aria-pressed={reviewedGuidance.includes(activeGuidance.label)} onClick={() => setReviewedGuidance((current) => current.includes(activeGuidance.label) ? current.filter((label) => label !== activeGuidance.label) : [...current, activeGuidance.label])}>{reviewedGuidance.includes(activeGuidance.label) ? 'Reviewed' : 'Mark reviewed'}</button></div>}
        </> : <div className="pulse-match-callout"><FeatureIcon aria-hidden="true" /><span><strong>{title}</strong><small>{subfeature ? 'This prototype navigation is a preview; records and actions are not connected to live institutional systems.' : 'Information shown here is a prototype and is not connected to live institutional records.'}</small></span></div>}
      </section>
    </section>
  )
}

function NavGroup({ title, items, active, onSelect, hideChildren = false }: { title: string; items: (Pick<DashboardFeature, 'label' | 'icon'> & Partial<Pick<DashboardFeature, 'badge' | 'children'>>)[]; active: string; onSelect: (label: string) => void; hideChildren?: boolean }) {
  const [collapsedMenus, setCollapsedMenus] = useState<Record<string, boolean>>({})

  return <div className="nav-group">{title && <p className="nav-label">{title}</p>}{items.map(({ label, icon: Icon, badge, children }) => {
    const hasChildren = !hideChildren && Boolean(children?.length)
    const selectedGroup = active === label || Boolean(children?.some((child) => child.label === active))
    const expanded = hasChildren && selectedGroup && !collapsedMenus[label]
    const submenuId = `nav-submenu-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

    return <div className="nav-entry" key={label}>
      <button type="button" className={`nav-item ${active === label ? 'active' : ''}`} aria-current={active === label ? 'page' : undefined} aria-expanded={hasChildren ? expanded : undefined} aria-controls={expanded ? submenuId : undefined} onClick={() => {
        const shouldCollapse = active === label && expanded
        setCollapsedMenus((current) => ({ ...current, [label]: shouldCollapse }))
        if (!shouldCollapse) onSelect(label)
      }}><Icon /><span>{label}</span>{badge && <b className="nav-badge">{badge}</b>}{hasChildren && <ChevronDown className={`nav-chevron ${expanded ? 'nav-chevron-open' : ''}`} aria-hidden="true" />}</button>
      {expanded && <div className="nav-submenu" id={submenuId}>{children?.map((child) => <button type="button" key={child.label} className={`nav-subitem ${active === child.label ? 'active' : ''}`} aria-current={active === child.label ? 'page' : undefined} onClick={() => {
        setCollapsedMenus((current) => ({ ...current, [label]: false }))
        onSelect(child.label)
      }}>{child.label}</button>)}</div>}
    </div>
  })}</div>
}
function StatCard({ label, value, delta, icon: Icon, positive }: { label: string; value: string; delta: string; icon: typeof Inbox; positive?: boolean }) { return <div className="stat-card glass-panel"><div className="stat-icon"><Icon /></div><div><span>{label}</span><div className="stat-value">{value} <small className={positive ? 'positive' : ''}>{positive ? '↑' : '↑'} {delta}</small></div></div></div> }
function Legend({ label, value, color }: { label: string; value: string; color: string }) { return <div className="legend-row"><i className={color} aria-hidden="true" /><span>{label}</span><b>{value}</b></div> }
