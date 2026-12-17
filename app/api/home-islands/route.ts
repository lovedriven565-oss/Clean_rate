import { buildHomeIslandPayload } from "@/lib/home/island-payload";

// Payload статичен, как и SSG-главная: seed-data — зеркало прод-D1.
export const dynamic = "force-static";

export async function GET() {
  return Response.json(buildHomeIslandPayload(), {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
