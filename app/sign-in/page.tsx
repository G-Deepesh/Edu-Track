import AuthForm from '@/components/auth-form'

function safeReturnPath(value: string | string[] | undefined) {
  if (typeof value !== 'string' || value.length > 2048) return '/'
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value)) return '/'
  return value
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const params = await searchParams
  return <AuthForm redirectTo={safeReturnPath(params.next)} />
}
