import { z } from 'zod';

export function getEnvs() {
  return z
    .object({
      MODE: z.string(),
    })
    .parse(import.meta.env);
}
