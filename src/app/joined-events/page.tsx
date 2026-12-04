"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Calendar, CheckCircle2, MapPin } from "lucide-react";
import { RouteGuard } from "@/components/ui/RouteGuard";
import { useSession } from "@/lib/auth-client";
import {
  apiRequest,
  exchangeSessionForJwt,
  getStoredJwt,
} from "@/lib/api-client";
import type { EventCategory } from "@/types/event";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PopulatedEventData {
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  eventType?: EventCategory;
  location?: string;
  eventDate?: string;
  thumbnailUrl?: string;
}

interface JoinedEventRecord {
  _id: string;
  eventId: string | PopulatedEventData;
  userEmail: string;
  userName?: string;
  eventTitle?: string;
  eventType?: EventCategory;
  eventLocation?: string;
  eventDate?: string;
  thumbnailUrl?: string;
  joinedAt?: string;
  event?: PopulatedEventData;
}

function getEventDetails(record: JoinedEventRecord): PopulatedEventData | undefined {
  if (record.event && typeof record.event === "object") {
    return record.event;
  }
  if (record.eventId && typeof record.eventId === "object") {
    return record.eventId;
  }
  return undefined;
}

function getTargetEventId(record: JoinedEventRecord): string {
  const details = getEventDetails(record);
  if (typeof details?._id === "string" && details._id) {
    return details._id;
  }
  if (typeof details?.id === "string" && details.id) {
    return details.id;
  }
  if (typeof record.eventId === "string") {
    return record.eventId;
  }
  return "";
}

function normalizeJoinedDate(record: JoinedEventRecord): string {
  const details = getEventDetails(record);
  return details?.eventDate || record.eventDate || "";
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Upcoming";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function JoinedEventsPage() {
  return (
    <RouteGuard>
      <JoinedEventsContent />
    </RouteGuard>
  );
}

function JoinedEventsContent() {
  const { data: session } = useSession();
  const [joinedList, setJoinedList] = useState<JoinedEventRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadJoinedEvents() {
      setLoading(true);
      try {
        let token = getStoredJwt();
        if (!token && session?.user?.email) {
          token = await exchangeSessionForJwt(
            session.user.email,
            session.user.name,
          );
        }

        if (!token) {
          if (active) setLoading(false);
          return;
        }

        const res = await apiRequest<{
          success: boolean;
          data: JoinedEventRecord[];
        }>("/api/joins/me", {
          requiresAuth: true,
        });

        if (active) {
          const items = Array.isArray(res.data) ? [...res.data] : [];
          // Sort chronologically by eventDate
          items.sort((a, b) => {
            const timeA = new Date(normalizeJoinedDate(a)).getTime() || 0;
            const timeB = new Date(normalizeJoinedDate(b)).getTime() || 0;
            return timeA - timeB;
          });
          setJoinedList(items);
        }
      } catch (err) {
        if (active) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Failed to load joined events.",
          );
          setJoinedList([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJoinedEvents();
    return () => {
      active = false;
    };
  }, [session?.user?.email, session?.user?.name]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Joined Events
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            All community events you have joined, sorted by event date.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link href="/events">Browse More Events</Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx} className="gap-0 overflow-hidden p-0">
              <div className="h-44 w-full animate-pulse bg-muted" />
              <CardHeader className="space-y-2 p-5">
                <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : joinedList.length === 0 ? (
        <Card className="p-12 text-center">
          <h2 className="text-lg font-semibold text-foreground">
            No joined events yet
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore upcoming local events and click &ldquo;Join Event&rdquo; to
            participate.
          </p>
          <Button asChild className="mt-5">
            <Link href="/events">Explore Upcoming Events</Link>
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {joinedList.map((item) => {
            const details = getEventDetails(item);
            const title =
              details?.title || item.eventTitle || "Community Service Event";
            const location =
              details?.location || item.eventLocation || "Local Area";
            const eventType =
              details?.eventType || item.eventType || "Community";
            const eventDate = normalizeJoinedDate(item);
            const thumbnail =
              details?.thumbnailUrl ||
              item.thumbnailUrl ||
              "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=80";
            const targetId = getTargetEventId(item);

            return (
              <Card
                key={item._id}
                className="flex h-full flex-col gap-0 overflow-hidden p-0 transition hover:shadow-md"
              >
                <div className="relative h-44 w-full overflow-hidden bg-muted">
                  <Image
                    src={thumbnail}
                    alt={title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>

                <CardHeader className="flex-1 space-y-2 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      {eventType}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Joined
                    </span>
                  </div>

                  <CardTitle className="line-clamp-1 text-lg font-semibold">
                    {title}
                  </CardTitle>

                  <CardContent className="space-y-1.5 p-0 pt-1 text-sm text-muted-foreground">
                    <p className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 shrink-0 text-primary" />
                      <span>{formatDate(eventDate)}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 shrink-0 text-primary" />
                      <span className="line-clamp-1">{location}</span>
                    </p>
                  </CardContent>
                </CardHeader>

                <CardFooter className="border-0 bg-transparent px-5 pb-5 pt-0">
                  {targetId ? (
                    <Button asChild variant="outline" className="w-full">
                      <Link href={`/events/${targetId}`}>
                        View Event Details
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      disabled
                    >
                      Details Unavailable
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}