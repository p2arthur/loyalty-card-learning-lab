const SERVER_PORT = Number(process.env.SERVER_PORT);
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

function checkServerPort() {
  if (!Number.isInteger(SERVER_PORT)) {
    throw new Error(`Server Port ${SERVER_PORT} is not valid`);
  }
}

function checkInternalApiKey() {
  if (!INTERNAL_API_KEY) {
    throw new Error("INTERNAL_API_KEY missing");
  }
}

export function checkConfig() {
  checkServerPort();
  checkInternalApiKey();
}

export const config = { SERVER_PORT, INTERNAL_API_KEY };
