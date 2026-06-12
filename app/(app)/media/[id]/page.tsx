import { auth } from "@/lib/auth";
import { db } from "@/db";
import { mediaItems, watchProgress } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Play, Clock, Calendar, Folder, ChevronLeft, Tag } from "lucide-react";
import { formatFileSize, formatYear, getProgressPercent, categoryEmoji } from "@/lib/utils";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function MediaDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();

  const [item] = await db.select().from(mediaItems).where(eq(mediaItems.id, id)).limit(1);
  if (!item) notFound();

  const [progress] = session?.user?.id
    ? await db
        .select()
        .from(watchProgress)
        .where(and(eq(watchProgress.userId, session.user.id), eq(watchProgress.mediaItemId, id)))
        .limit(1)
    : [undefined];

  const progressPercent = progress ? getProgressPercent(progress.position, progress.duration) : 0;
  const emoji = categoryEmoji(item.category);
  const tags: string[] = Array.isArray(item.tags) ? item.tags : [];

  return (
    <div className="min-h-screen">
      {/* Header band */}
      <div className="relative h-[20vh] md:h-[30vh] overflow-hidden bg-surface">
        <div className="absolute inset-0 flex items-center justify-center opacity-5 select-none pointer-events-none">
          <span style={{ fontSize: "20vw" }}>{emoji}</span>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute top-4 left-4">
          <Link
            href="javascript:history.back()"
            className="flex items-center gap-1.5 text-sm text-white/80 hover:text-white transition-colors bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 md:px-6 -mt-10 relative z-10 pb-12">
        <div className="flex flex-row gap-4 md:gap-8">
          {/* Icon card */}
          <div className="flex-shrink-0 w-20 md:w-36">
            <div className="aspect-[2/3] rounded-xl overflow-hidden bg-card shadow-2xl flex items-center justify-center border border-white/5">
              <span style={{ fontSize: "3rem" }}>{emoji}</span>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-bold text-lg md:text-4xl text-white leading-tight">
              {item.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs md:text-sm text-muted">
              <span className="flex items-center gap-1">
                <Folder className="w-3 h-3" />
                {item.category}
                {item.subcategory ? ` / ${item.subcategory}` : ""}
              </span>
              {item.year && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {item.year}
                </span>
              )}
              {item.size > 0 && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatFileSize(item.size)}
                </span>
              )}
              {item.resolution && (
                <span className="bg-white/10 rounded px-2 py-0.5 text-xs font-medium text-white">
                  {item.resolution}
                </span>
              )}
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 text-xs bg-white/5 border border-white/10 rounded-full px-3 py-1 text-muted"
                  >
                    <Tag className="w-2.5 h-2.5" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <p className="text-muted text-xs mt-3 font-mono truncate opacity-50">
              {item.filePath}
            </p>

            <div className="mt-4">
              <Link
                href={`/watch/${item.id}`}
                className="inline-flex items-center gap-2 bg-white text-black font-bold rounded-xl px-5 py-2.5 text-sm transition-colors hover:bg-white/90"
              >
                <Play className="w-4 h-4 fill-black" />
                {progressPercent > 0 && !progress?.completed ? "Resume" : "Play"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
