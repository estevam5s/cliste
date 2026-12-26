import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { destinoSeguro } from "@/lib/destino"

export const dynamic = "force-dynamic"

// Troca o `code` do OAuth (Google) por uma sessão e SÓ ENTÃO redireciona para o app.
// Sem esta rota, o login com Google voltava para /dashboard com `?code=...` ainda
// não trocado; o middleware (SSR) não via sessão e devolvia para /auth — parecendo
// que "o botão não funcionava / voltava ao login".
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = destinoSeguro(searchParams.get("next"), "/dashboard")

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          },
        },
      },
    )
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${next}`)
  }

  return NextResponse.redirect(`${origin}/auth?error=oauth`)
}
