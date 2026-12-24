import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return req.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          req.cookies.set({
            name,
            value,
            ...options,
          })
          res = NextResponse.next({
            request: {
              headers: req.headers,
            },
          })
          res.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          req.cookies.set({
            name,
            value: '',
            ...options,
          })
          res = NextResponse.next({
            request: {
              headers: req.headers,
            },
          })
          res.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Se tentar acessar /dashboard sem estar logado, redireciona para /auth
  if (req.nextUrl.pathname.startsWith('/dashboard') && !session) {
    return NextResponse.redirect(new URL('/auth', req.url))
  }

  // 2 níveis de acesso: /admin é EXCLUSIVO do administrador.
  if (req.nextUrl.pathname.startsWith('/admin')) {
    if (!session) return NextResponse.redirect(new URL('/auth', req.url))
    const admins = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || 'contato@estevamsouza.com.br,admin@estevamsouza.com.br')
      .split(',').map((s) => s.trim().toLowerCase())
    if (!admins.includes((session.user.email || '').toLowerCase())) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  // (Sem tela de onboarding de nicho — o nicho é escolhido dentro do dashboard.)

  // Se estiver logado e tentar acessar /auth, vai direto ao painel
  if (req.nextUrl.pathname === '/auth' && session) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  // Se estiver em /onboarding e já completou, redireciona para /dashboard
  if (req.nextUrl.pathname === '/onboarding' && session) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_completed')
      .eq('id', session.user.id)
      .single()

    if (profile?.onboarding_completed) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  // Se não está logado e tenta acessar /onboarding, redireciona para /auth
  if (req.nextUrl.pathname === '/onboarding' && !session) {
    return NextResponse.redirect(new URL('/auth', req.url))
  }

  return res
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/admin', '/auth', '/onboarding'],
}
