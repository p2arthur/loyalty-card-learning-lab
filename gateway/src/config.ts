function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Env var ${name} is missing`);
  }

  return value;
}

export const config = {
  GATEWAY_PORT: requireEnv("GATEWAY_PORT"),
  INTERNAL_API_KEY: requireEnv("INTERNAL_API_KEY"),
  SERVER_URL: requireEnv("SERVER_URL"),
  BUCKET_LIMIT: requireEnv("BUCKET_LIMIT"),
  REFIL_RATE: requireEnv("REFIL_RATE"),
  REDIS_URL: requireEnv("REDIS_URL"),
  JWT_SECRET: requireEnv("JWT_SECRET"),
};
