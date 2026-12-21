function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Env var ${name} is missing`);
  }

  return value;
}

export const config = {
  SERVER_PORT: requireEnv("SERVER_PORT"),
  INTERNAL_API_KEY: requireEnv("INTERNAL_API_KEY"),
  REDIS_URL: requireEnv("REDIS_URL"),
  JWT_SECRET: requireEnv("JWT_SECRET"),
};
