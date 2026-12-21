/**
 * Middleware de auth: mantém a sessão Supabase fresca a cada request
 * (refresh do token), redireciona pra /login quando não há sessão e
 * faz gating por role:
 *   - cliente externo: só pode acessar /portal/** (e públicas)
 *   - staff (admin/interno): qualquer rota interna
 *   - rota raiz "/" redireciona por role (cliente→/portal, staff→/foco; no celular staff→/backlog)
 */
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PUBLIC_PATHS = ['/login', '/auth/callback', '/auth/confirm'];
// Cliente externo só usa o portal. O guia do ajuda (markdown estático) precisa
// passar também: sem ele, o fetch era redirecionado pra /portal e o modal de
// ajuda renderizava o HTML da página (tela de carregamento infinita).
const CLIENTE_ALLOWED = ['/portal', '/docs/HOWTO_CLIENTE.md'];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    if (pathname !== '/') url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname === '/login') {
    const url = request.nextUrl.clone();
    url.pathname = request.nextUrl.searchParams.get('next') || '/';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // Role gating — só rola se há user e a rota não é pública.
  // Consultamos pessoas.role pelo user_id (RLS staff_all + cliente_self
  // cobre ambos os casos). Se a pessoa ainda não estiver vinculada,
  // deixamos passar — o DataProvider faz o RPC link no boot e o
  // próximo request já terá a role correta.
  if (user && !isPublic) {
    const { data: pessoa } = await supabase
      .from('pessoas')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();
    let role = pessoa?.role as 'admin' | 'interno' | 'cliente' | undefined;
    // Primeiro acesso: a pessoa ainda não está vinculada ao login. Sem a
    // role, o cliente caía em /foco (tela do time, vazia) até dar F5. O RPC
    // vincula pelo e-mail do JWT (security definer) e devolve a role.
    if (!pessoa) {
      const { data: vinculada } = await supabase.rpc('app_link_current_user_to_pessoa');
      const linha = Array.isArray(vinculada) ? vinculada[0] : vinculada;
      role = (linha as { role?: string } | null)?.role as typeof role;
    }

    // "/" → redireciona por role
    if (pathname === '/') {
      const url = request.nextUrl.clone();
      // Celular não tem o Meu foco (só Resumo · Backlog · Portal): time vai
      // para o Backlog. Ex.: clique na notificação do sistema com o app fechado
      const celular = /Mobi|Android|iPhone|iPad|iPod/i.test(request.headers.get('user-agent') ?? '');
      url.pathname = role === 'cliente' ? '/portal' : celular ? '/backlog' : '/foco';
      return NextResponse.redirect(url);
    }

    // Cliente externo: bloqueia rotas internas
    if (role === 'cliente') {
      const allowed = CLIENTE_ALLOWED.some(
        (p) => pathname === p || pathname.startsWith(p + '/'),
      );
      if (!allowed) {
        const url = request.nextUrl.clone();
        url.pathname = '/portal';
        url.search = '';
        return NextResponse.redirect(url);
      }
    }
  }

  return response;
}

export const config = {
  // Roda em tudo menos assets estáticos.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
