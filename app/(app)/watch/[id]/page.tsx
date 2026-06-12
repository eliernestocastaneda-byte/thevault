import { auth } from "@/lib/auth";
import { db } from "@/db";
import { mediaItems, watchProgress } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import { VideoPlayer } from "@/components/player/VideoPlayer";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const [item] = await db.select().from(mediaItems).where(eq(mediaItems.id, id)).limit(1);
  if (!item) notFound();

  const [progress] = await db
    .select()
    .from(watchProgress)
    .where(and(eq(watchProgress.userId, session.user.id), eq(watchProgress.mediaItemId, id)))
    .limit(1);

  // Stream URL goes through our proxy route which resolves the provider token server-side
  const streamUrl = `/api/stream?id=${id}`;

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <VideoPlayer
        mediaItemId={id}
        streamUrl={streamUrl}
        title={item.title}
        startPosition={progress?.position || 0}
        duration={progress?.duration || 0}
      />
    </div>
  );
}
