import { zValidator } from '@hono/zod-validator';
import { HTTPException } from 'hono/http-exception';
import type { z } from 'zod';

export function validate<Target extends 'json' | 'param', Schema extends z.ZodType>(target: Target, schema: Schema) {
	return zValidator(target, schema, (result) => {
		if (!result.success)
			throw new HTTPException(400, { message: result.error.issues[0]?.message ?? 'Demande invalide.' });
	});
}
