import { buildVideoStoryPayload } from "@/lib/home/video-story-payload";

// Как и главная, payload статичен: seed-data — зеркало прод-D1.
export const dynamic = "force-static";

export async function GET() {
  return Response.json(buildVideoStoryPayload(), {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
