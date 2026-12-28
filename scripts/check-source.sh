#!/bin/sh
misplaced=$(git ls-files --cached --others --exclude-standard 'apps/api/src/features' |
	grep -vE '^apps/api/src/features/[^/]+/(routes|service|service\.test)\.ts$')

if [ -n "$misplaced" ]; then
	printf 'error feature-files: a feature holds routes.ts, service.ts and service.test.ts\n%s\n' "$misplaced"
	exit 1
fi
