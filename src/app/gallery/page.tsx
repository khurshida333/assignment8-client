"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  LayoutGrid,
  MapPin,
  Plus,
  Rows3,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MomentPhoto {
  url: string;
  caption?: string;
}

interface EventMomentItem {
  _id: string;
  title: string;
  tag: string;
  area: string;
  description?: string;
  photos: MomentPhoto[];
  creatorName?: string;
}

interface LightboxState {
  momentTitle: string;
  momentArea: string;
  photos: MomentPhoto[];
  index: number;
}

const FILTER_TAGS = [
  "All",
  "Cleanup",
  "Plantation",
  "Donation",
  "Education",
  "Healthcare",
  "Community",
];

function getPhotoGridClass(count: number, layoutMode: "grid" | "strip"): string {
  if (layoutMode === "strip") {
    return "flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory";
  }

  // Adapts cleanly so rows never feel lopsided regardless of how many photos (1–10)
  if (count === 1) {
    return "grid grid-cols-1 gap-4";
  }
  if (count === 2) {
    return "grid grid-cols-1 gap-4 sm:grid-cols-2";
  }
  if (count === 4) {
    return "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2";
  }
  return "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";
}

function MomentPhotoTile({
  photo,
  index,
  momentTitle,
  isStrip,
  onOpen,
}: {
  photo: MomentPhoto;
  index: number;
  momentTitle: string;
  isStrip: boolean;
  onOpen: () => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`group overflow-hidden rounded-xl border bg-muted/20 transition hover:border-primary/40 hover:shadow-sm ${
        isStrip ? "w-72 shrink-0 snap-start sm:w-80" : ""
      }`}
    >
      <button
        type="button"
        onClick={onOpen}
        className="relative block h-52 w-full overflow-hidden bg-muted text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {failed || !photo.url ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground">
            <ImageOff className="h-6 w-6" />
            <span className="text-xs">Image unavailable</span>
          </div>
        ) : (
          <Image
            src={photo.url}
            alt={photo.caption || `${momentTitle} photo ${index + 1}`}
            fill
            unoptimized
            onError={() => setFailed(true)}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        )}
        <span className="absolute right-2.5 top-2.5 rounded-full bg-background/85 px-2 py-0.5 text-[11px] font-medium text-foreground backdrop-blur-sm">
          #{index + 1}
        </span>
      </button>

      {photo.caption && (
        <p className="px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          {photo.caption}
        </p>
      )}
    </div>
  );
}

export default function GalleryPage() {
  const [moments, setMoments] = useState<EventMomentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [layoutMode, setLayoutMode] = useState<"grid" | "strip">("grid");
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchMoments() {
      setLoading(true);
      try {
        const query =
          selectedTag !== "All"
            ? `/api/moments?tag=${encodeURIComponent(selectedTag)}`
            : "/api/moments";
        const res = await apiRequest<{
          success: boolean;
          data: EventMomentItem[];
        }>(query);

        if (active) {
          setMoments(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        if (active) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load gallery."
          );
          setMoments([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMoments();
    return () => {
      active = false;
    };
  }, [selectedTag]);

  const filteredMoments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return moments;
    return moments.filter((m) => {
      const hay = `${m.title} ${m.area} ${m.tag} ${m.description || ""} ${
        m.creatorName || ""
      }`.toLowerCase();
      return hay.includes(q);
    });
  }, [moments, searchQuery]);

  const totalPhotos = useMemo(
    () =>
      filteredMoments.reduce(
        (sum, m) => sum + Math.min(m.photos?.length || 0, 10),
        0
      ),
    [filteredMoments]
  );

  const stepLightbox = (delta: number) => {
    setLightbox((prev) => {
      if (!prev || prev.photos.length === 0) return null;
      const nextIndex =
        (prev.index + delta + prev.photos.length) % prev.photos.length;
      return { ...prev, index: nextIndex };
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Community Moments Gallery
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Photo stories shared by volunteers across local drives.
          </p>
        </div>

        <Button asChild className="gap-2 self-start sm:self-auto">
          <Link href="/add-moment">
            <Plus className="h-4 w-4" />
            Add Event Moments
          </Link>
        </Button>
      </div>

      {/* Filter, Search & Layout Controls */}
      <div className="mb-8 space-y-4 rounded-xl border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by event title, area, or volunteer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-background"
            />
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs text-muted-foreground">
              {filteredMoments.length}{" "}
              {filteredMoments.length === 1 ? "moment" : "moments"} ·{" "}
              {totalPhotos} {totalPhotos === 1 ? "photo" : "photos"}
            </span>

            <div className="inline-flex rounded-lg border bg-background p-0.5">
              <Button
                type="button"
                size="sm"
                variant={layoutMode === "grid" ? "default" : "ghost"}
                onClick={() => setLayoutMode("grid")}
                className="h-8 gap-1.5 px-2.5 text-xs"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </Button>
              <Button
                type="button"
                size="sm"
                variant={layoutMode === "strip" ? "default" : "ghost"}
                onClick={() => setLayoutMode("strip")}
                className="h-8 gap-1.5 px-2.5 text-xs"
              >
                <Rows3 className="h-3.5 w-3.5" />
                Strip
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TAGS.map((tag) => (
            <Button
              key={tag}
              type="button"
              size="sm"
              variant={selectedTag === tag ? "default" : "outline"}
              onClick={() => setSelectedTag(tag)}
            >
              {tag}
            </Button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-6">
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden">
              <CardHeader className="space-y-2 border-b">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-6 w-1/2 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="h-52 animate-pulse rounded-xl bg-muted" />
                <div className="h-52 animate-pulse rounded-xl bg-muted" />
                <div className="h-52 animate-pulse rounded-xl bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredMoments.length === 0 ? (
        <Card className="p-12 text-center">
          <h2 className="text-lg font-semibold">No matching moments found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your search filter or share a new community moment.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {(searchQuery || selectedTag !== "All") && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTag("All");
                }}
              >
                Reset Filters
              </Button>
            )}
            <Button asChild>
              <Link href="/add-moment">Add Event Moments</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-8">
          {filteredMoments.map((moment) => {
            const visiblePhotos = (moment.photos || []).slice(0, 10);

            return (
              <Card key={moment._id} className="overflow-hidden shadow-sm">
                <CardHeader className="border-b bg-muted/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                      <Sparkles className="h-3 w-3" />
                      {moment.tag}
                    </span>
                    <span className="rounded-full border bg-background px-2.5 py-0.5 text-xs text-muted-foreground">
                      {visiblePhotos.length}{" "}
                      {visiblePhotos.length === 1 ? "photo" : "photos"}
                    </span>
                  </div>

                  <CardTitle className="text-xl font-bold sm:text-2xl">
                    {moment.title}
                  </CardTitle>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {moment.area}
                    </span>
                    {moment.creatorName && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-primary" />
                        {moment.creatorName}
                      </span>
                    )}
                  </div>

                  {moment.description && (
                    <p className="pt-1 text-sm leading-relaxed text-muted-foreground">
                      {moment.description}
                    </p>
                  )}
                </CardHeader>

                <CardContent className="pt-6">
                  <div
                    className={getPhotoGridClass(visiblePhotos.length, layoutMode)}
                  >
                    {visiblePhotos.map((photo, index) => (
                      <MomentPhotoTile
                        key={`${moment._id}-${index}`}
                        photo={photo}
                        index={index}
                        momentTitle={moment.title}
                        isStrip={layoutMode === "strip"}
                        onOpen={() =>
                          setLightbox({
                            momentTitle: moment.title,
                            momentArea: moment.area,
                            photos: visiblePhotos,
                            index,
                          })
                        }
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal for Full-Size Photo Viewing */}
      {lightbox && lightbox.photos[lightbox.index] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-xl border bg-background shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {lightbox.momentTitle}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {lightbox.momentArea} · Photo {lightbox.index + 1} of{" "}
                  {lightbox.photos.length}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setLightbox(null)}
                aria-label="Close photo viewer"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="relative h-72 w-full bg-muted sm:h-[28rem]">
              <Image
                src={lightbox.photos[lightbox.index].url}
                alt={
                  lightbox.photos[lightbox.index].caption || lightbox.momentTitle
                }
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-contain"
              />

              {lightbox.photos.length > 1 && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    onClick={() => stepLightbox(-1)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full shadow"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    onClick={() => stepLightbox(1)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full shadow"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>

            {lightbox.photos[lightbox.index].caption && (
              <div className="border-t bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
                {lightbox.photos[lightbox.index].caption}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}