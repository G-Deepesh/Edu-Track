import AuthForm from '@/components/auth-form'

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const params = await searchParams
  const candidate = typeof params.next === 'string' ? params.next : ''
  const redirectTo = candidate === '/?section=attendance' || /^\/attendance\/check-in\?token=[A-Za-z0-9_.-]{1,1200}$/.test(candidate) ? candidate : '/'
  return <AuthForm redirectTo={redirectTo} />
}
