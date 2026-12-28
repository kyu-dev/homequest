#!/bin/sh
status=0

report() {
	if [ -n "$2" ]; then
		printf '\n  error %s\n%s\n' "$1" "$2"
		status=1
	fi
}

search() {
	git grep --untracked -nE "$@" || true
}

report 'no-any: describe the type, or use unknown' \
	"$(search '(:|<|[|]|&|,|[^A-Za-z]as|=|=>) *any *([],;)>|&={[]|$)' -- '*.ts' '*.svelte')"

report 'ui-never-touches-api-or-native: not even for a type' \
	"$(search "(from|import\\() *['\"][^'\"]*(/(api|native|components)/|@homequest/api|@capacitor)" -- 'apps/mobile/src/lib/ui')"

report 'feature-files: a feature holds routes.ts, service.ts and service.test.ts' \
	"$(git ls-files --cached --others --exclude-standard 'apps/api/src/features' | grep -vE '^apps/api/src/features/[^/]+/(routes|service|service\.test)\.ts$')"

exit $status
