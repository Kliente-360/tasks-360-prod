#!/usr/bin/env bash
# Web Push (dez/2026) · setup único das notificações do sistema.
#
# Uso (na raiz do repo, com o Supabase CLI logado e linkado):
#   ./scripts/setup-web-push.sh mailto:alguem@kliente360.com
#
# 1. Gera o par de chaves VAPID e grava nos secrets das edge functions
#    (pula se já existir · trocar as chaves obriga todos a reativar).
# 2. Publica a edge function send-push (sem verify-jwt: o trigger do banco
#    chama sem token; a função só envia notificação recente e não enviada).
# 3. Confere se a função devolve a chave pública.
# Depois: rodar supabase/migrations/2026-12-21_web_push.sql no SQL Editor.
set -euo pipefail

SUBJECT="${1:-}"
if [[ ! "$SUBJECT" =~ ^(mailto:|https://) ]]; then
  echo "Informe o contato VAPID: ./scripts/setup-web-push.sh mailto:alguem@kliente360.com" >&2
  exit 1
fi

if supabase secrets list 2>/dev/null | grep -q VAPID_PRIVATE_KEY; then
  echo "• Chaves VAPID já existem nos secrets · mantidas"
  supabase secrets set VAPID_SUBJECT="$SUBJECT" >/dev/null
else
  echo "• Gerando chaves VAPID…"
  KEYS="$(npx --yes web-push@3.6.7 generate-vapid-keys --json)"
  PUB="$(node -e 'console.log(JSON.parse(process.argv[1]).publicKey)' "$KEYS")"
  PRIV="$(node -e 'console.log(JSON.parse(process.argv[1]).privateKey)' "$KEYS")"
  supabase secrets set VAPID_PUBLIC_KEY="$PUB" VAPID_PRIVATE_KEY="$PRIV" VAPID_SUBJECT="$SUBJECT" >/dev/null
  echo "• Secrets gravados (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT)"
fi

echo "• Publicando send-push…"
supabase functions deploy send-push --no-verify-jwt

REF="$(cat supabase/.temp/project-ref)"
echo "• Testando GET https://$REF.supabase.co/functions/v1/send-push"
sleep 3
curl -s "https://$REF.supabase.co/functions/v1/send-push"; echo

cat <<MSG

Falta 1 passo: rodar no SQL Editor do Supabase o arquivo
  supabase/migrations/2026-12-21_web_push.sql
Depois, no app: sino → "Ativar" (em cada aparelho).
MSG
