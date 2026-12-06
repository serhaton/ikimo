#!/bin/sh
# Push öncesi gizli anahtar taraması: sahneye alınmış değişikliklerde (ya da verilen
# aralıkta) anahtar, şifre ve jeton kalıpları arar. Bulursa 1 ile çıkar.
#   scripts/secret-scan.sh            → git diff --cached
#   scripts/secret-scan.sh origin/main..HEAD
RANGE="${1:---cached}"
PATTERN='(sb_secret_[A-Za-z0-9_-]{8,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|sbp_[a-f0-9]{30,}|SUPABASE_DB_PASSWORD=.+|(password|passwd|secret|api[_-]?key|token)["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"'[:space:]]{12,}["'"'"'])'
FOUND=$(git diff $RANGE -U0 | grep -E '^\+' | grep -vE '^\+\+\+' | grep -nEi "$PATTERN" | grep -vE "PATTERN=|SUPABASE_DB_PASSWORD=\$|SUPABASE_DB_PASSWORD=\.\.\.|\"env\([A-Z_]+\)\"" )
if [ -n "$FOUND" ]; then
  echo "GİZLİ ANAHTAR ŞÜPHESİ:"; echo "$FOUND"; exit 1
fi
echo "gizli anahtar taraması: temiz"
