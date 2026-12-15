import { getStore } from "@netlify/blobs";

// Anonymous gameplay event sink. Events land as individual blob keys so
// reads never race; inspect via a reader script or the Netlify dashboard.
export default async (req) => {
  if (req.method !== "POST") return new Response("ok");
  try {
    const body = await req.text();
    if (!body || body.length > 2000) return new Response("bad", { status: 400 });
    const data = JSON.parse(body);
    if (typeof data.ev !== "string" || data.ev.length > 40) {
      return new Response("bad", { status: 400 });
    }
    const store = getStore("slipcatch-events");
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await store.set(key, JSON.stringify(data));
  } catch (e) {
    return new Response("err", { status: 500 });
  }
  return new Response("ok");
};
