import { join } from 'node:path';
import { openStore, RequestError } from './store.mjs';

let store;
export function getStore() {
  store ??= openStore(process.env.ACCESS_DB_PATH || join(process.cwd(), 'data', 'requests.sqlite'));
  return store;
}

export async function parseBody(request) {
  try {
    return await request.json();
  } catch {
    throw new RequestError('Send a valid JSON body.');
  }
}

export async function respond(work, status = 200) {
  try {
    return Response.json(await work(), { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof RequestError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ error: 'The request could not be saved or loaded. Try again.' }, { status: 500 });
  }
}
