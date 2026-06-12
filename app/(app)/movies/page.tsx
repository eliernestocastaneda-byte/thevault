import { db } from "@/db";
import { mediaItems } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { MediaCard } from "@/components/media/MediaCard";
import { MediaItem } from "@/types";

export default async function BrowsePage() {
  const items = await db
    .select()
    .from(mediaItems)
    .where(eq(mediaItems.status, "categorized"))
    .orderBy(desc(mediaItems.addedAt));

  const byCategory = items.reduce<Record<string, MediaItem[]>>((acc, item) => {
    const cat = item.category || "Uncategorized";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item as MediaItem);
    return acc;
  }, {});

  const categories = Object.keys(byCategory).sort();

  return (
    <div className="pt-6 pb-12">
      <div className="px-4 md:px-6 mb-6">
        <h1 className="font-display font-bold text-2xl md:text-3xl text-white">Browse</h1>
        <p className="text-muted text-sm mt-1">{items.length} {items.length === 1 ? "video" : "videos"}</p>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
          <div className="text-6xl mb-4">📁</div>
          <h2 className="font-display font-bold text-xl text-white mb-2">Nothing here yet</h2>
          <p className="text-muted text-sm max-w-xs">Connect a drive and scan your library to get started.</p>
        </div>
      ) : (
        <div className="space-y-10 px-4 md:px-6">
          {categories.map((cat) => (
            <section key={cat}>
              <h2 className="font-display font-semibold text-lg text-white mb-4">{cat}</h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 md:gap-4">
                {byCategory[cat].map((item) => (
                  <MediaCard key={item.id} item={item} size="sm" />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
