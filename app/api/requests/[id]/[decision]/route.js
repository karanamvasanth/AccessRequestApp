import { getStore, parseBody, respond } from '../../../../../lib/api.mjs';

export const runtime = 'nodejs';

export function POST(request, { params }) {
  return respond(async () => {
    const { id, decision } = await params;
    return getStore().decide(Number(id), decision, await parseBody(request));
  });
}
