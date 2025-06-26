import axios, { type AxiosRequestConfig } from 'axios';
import { z } from 'zod';

import { getEnvs } from './env';

const publicConfigSchema = z.object({
  WS_BASE_IP: z.string().min(1),
});

export async function getPublicConfig(config?: AxiosRequestConfig<unknown>) {
  const envs = getEnvs();
  const cfgPath = envs.MODE === 'development' ? '/config.dev.json' : '/config.json';
  const { data } = await axios.get(cfgPath, config);

  return publicConfigSchema.parseAsync(data);
}
