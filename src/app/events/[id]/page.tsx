"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  UserCheck,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import {
  apiRequest,
  exchangeSessionForJwt,
  getStoredJwt,
} from "@/lib/api-client";
import type { SocialEvent } from "@/types/event";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatFullDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

interface JoinedEventReference {
  _id?: string;
  id?: string;
}

interface JoinRecord {
  eventId?: string | JoinedEventReference | null;
  event?: JoinedEventReference | null;
}

function getJoinedEventId(record: JoinRecord): string | null {
  const references = [record.event, record.eventId];

  for (const reference of references) {
    if (typeof reference === "string") return reference;
    if (reference && typeof reference === "object") {
      if (typeof reference._id === "string") return reference._id;
      if (typeof reference.id === "string") return reference.id;
    }
  }

  return null;
}

function EventDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();

  const eventId = params?.id;
  const [event, setEvent] = useState<SocialEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let isMounted = true;

    async function loadEvent() {
      setLoading(true);
      try {
        const res = await apiRequest<{ success: boolean; data: SocialEvent }>(
          `/api/events/${eventId}`
        );
        if (isMounted) {
          setEvent(res.data);
        }
      } catch (err) {
        if (isMounted) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Could not load event details."
          );
          setEvent(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadEvent();
    return () => {
      isMounted = false;
    };
  }, [eventId]);

  // Restore the current user's join status after a reload or direct visit.
  useEffect(() => {
    if (!eventId || sessionLoading) return;

    if (!session?.user?.email) return;

    let isMounted = true;

    async function loadJoinStatus() {
      try {
        let token = getStoredJwt();
        if (!token && session?.user?.email) {
          token = await exchangeSessionForJwt(
            session.user.email,
            session.user.name
          );
        }

        if (!token) return;

        const res = await apiRequest<{ success: boolean; data: JoinRecord[] }>(
          "/api/joins/me",
          { requiresAuth: true }
        );

        if (!isMounted) return;

        const records = Array.isArray(res.data) ? res.data : [];
        setHasJoined(
          records.some((record) => getJoinedEventId(record) === eventId)
        );
      } catch {
        // Join status is best-effort; keep the Join button available.
      }
    }

    loadJoinStatus();

    return () => {
      isMounted = false;
    };
  }, [eventId, sessionLoading, session?.user?.email, session?.user?.name]);

  const handleJoinEvent = async () => {
    if (!event?._id || sessionLoading) return;

    if (!session?.user) {
      toast.error("Please log in first to join this event.");
      router.push(
        `/login?callbackUrl=${encodeURIComponent(`/events/${event._id}`)}`
      );
      return;
    }

    setJoining(true);
    try {
      let token = getStoredJwt();
      if (!token && session.user.email) {
        token = await exchangeSessionForJwt(
          session.user.email,
          session.user.name
        );
      }

      if (!token) {
        toast.error("Session token missing. Please log in again.");
        router.push(
          `/login?callbackUrl=${encodeURIComponent(`/events/${event._id}`)}`
        );
        return;
      }

      await apiRequest("/api/joins", {
        method: "POST",
        requiresAuth: true,
        body: JSON.stringify({
          eventId: event._id,
          userName: session.user.name || "Volunteer",
        }),
      });

      setHasJoined(true);
      toast.success("You have joined this event! View it in Joined Events.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to join event.";
      if (message.toLowerCase().includes("already joined")) {
        setHasJoined(true);
      }
      toast.error(message);
    } finally {
      setJoining(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm" className="gap-1.5">
          <Link href="/events">
            <ArrowLeft className="h-4 w-4" />
            Back to Upcoming Events
          </Link>
        </Button>

        {event && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {event.eventType}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <Card className="gap-0 overflow-hidden p-0 lg:col-span-2">
            <div className="h-56 w-full animate-pulse bg-muted sm:h-64" />
            <CardHeader className="space-y-3 p-6">
              <div className="h-7 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-4 w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
            </CardHeader>
          </Card>
          <Card className="h-64 animate-pulse bg-muted/40" />
        </div>
      ) : !event ? (
        <Card className="p-12 text-center">
          <h1 className="text-2xl font-bold text-foreground">
            Event Not Found
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This event may have been removed or the link is invalid.
          </p>
          <Button asChild className="mt-6">
            <Link href="/events">Browse Upcoming Events</Link>
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left Column: Compact Cover + Description */}
          <div className="space-y-6 lg:col-span-2">
            <Card className="gap-0 overflow-hidden p-0 shadow-sm">
              <div className="relative h-52 w-full overflow-hidden bg-muted sm:h-64">
                <Image
                  src={event.thumbnailUrl}
                  alt={event.title}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover"
                />
              </div>

              <CardHeader className="space-y-2 border-b px-6 py-5">
                <CardTitle className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {event.title}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Organized by{" "}
                  <span className="font-medium text-foreground">
                    {event.creatorName || event.creatorEmail}
                  </span>
                </p>
              </CardHeader>

              <CardContent className="space-y-3 px-6 py-6">
                <h2 className="text-base font-semibold text-foreground sm:text-lg">
                  About This Initiative
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {event.description}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Quick Facts & Join Action */}
          <div className="space-y-4">
            <Card className="sticky top-24 shadow-sm">
              <CardHeader className="border-b pb-4">
                <CardTitle className="text-lg font-semibold">
                  Event Details &amp; Participation
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                <div className="space-y-3.5 text-sm">
                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Date &amp; Schedule
                      </p>
                      <p className="font-medium text-foreground">
                        {formatFullDate(event.eventDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Location
                      </p>
                      <p className="font-medium text-foreground">
                        {event.location}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">
                        Organizer Contact
                      </p>
                      <p className="truncate font-medium text-foreground">
                        {event.creatorName || event.creatorEmail}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  size="lg"
                  onClick={handleJoinEvent}
                  disabled={joining || hasJoined}
                  className="w-full gap-2"
                >
                  {joining ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Joining...
                    </>
                  ) : hasJoined ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Joined Event
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" />
                      Join Event
                    </>
                  )}
                </Button>

                {!sessionLoading && !session?.user && (
                  <p className="text-center text-xs text-muted-foreground">
                    You will be asked to log in before joining.
                  </p>
                )}

                {hasJoined && (
                  <div className="space-y-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      You&apos;re on the volunteer list for this event.
                    </p>
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link href="/joined-events">View Joined Events</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </section>
  );
}

export default function EventDetailsPage() {
  return (
    <Suspense
      fallback={
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-6 h-8 w-44 animate-pulse rounded bg-muted" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <Card className="gap-0 overflow-hidden p-0 lg:col-span-2">
              <div className="h-64 w-full animate-pulse bg-muted" />
              <CardHeader className="space-y-3 p-6">
                <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
              </CardHeader>
            </Card>
            <Card className="h-64 animate-pulse bg-muted/40" />
          </div>
        </section>
      }
    >
      <EventDetailsContent />
    </Suspense>
  );
}