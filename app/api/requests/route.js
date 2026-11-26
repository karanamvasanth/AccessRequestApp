import { getStore, parseBody, respond } from '../../../lib/api.mjs';

export const runtime = 'nodejs';

export function GET() {
  return respond(() => getStore().list());
}

export function POST(request) {
  return respond(async () => getStore().create(await parseBody(request)), 201);
}
