"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  HandHeart,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Sprout,
  Users,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import type { SocialEvent } from "@/types/event";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface MomentPhoto {
  url: string;
  caption?: string;
}

interface EventMomentItem {
  _id: string;
  title: string;
  tag: string;
  area: string;
  photos: MomentPhoto[];
}

const NEWSLETTER_STORAGE_PREFIX = "letshelp_newsletter_email:";
const NEWSLETTER_EVENT = "letshelp-newsletter-change";

const FEATURES = [
  {
    icon: HandHeart,
    title: "Local Service Discovery",
    description:
      "Find neighborhood cleanups, blanket distributions, and volunteer drives happening near you.",
  },
  {
    icon: Users,
    title: "Instant Volunteer Joining",
    description:
      "Reserve your spot in upcoming initiatives and keep track of every event you commit to.",
  },
  {
    icon: ShieldCheck,
    title: "Organizer Event Control",
    description:
      "Create new community drives and update or remove your own events anytime with full ownership.",
  },
];

const GALLERY_ITEMS = [
  {
    title: "Neighborhood Clean-Up Drive",
    area: "Mirpur & Local Wards",
    tag: "Cleanup",
    image:
      "https://images.unsplash.com/photo-1532996161976-7903dd2c3dea?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Warm Blankets for Winter",
    area: "Mohammadpur & Nearby Zones",
    tag: "Donation",
    image:
      "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Green Canopy Plantation",
    area: "Parks & Riverbanks",
    tag: "Plantation",
    image:
      "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=900&q=80",
  },
];

function formatEventDate(dateStr: string) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return "Upcoming";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getAdaptiveGridClass(count: number) {
  if (count === 1) return "grid grid-cols-1 gap-6 max-w-md mx-auto";
  if (count === 2) return "grid grid-cols-1 gap-6 md:grid-cols-2";
  return "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3";
}

function getStorageKeyForEmail(email?: string | null) {
  if (!email) return null;
  return `${NEWSLETTER_STORAGE_PREFIX}${email.trim().toLowerCase()}`;
}

function subscribeNewsletter(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(NEWSLETTER_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(NEWSLETTER_EVENT, onChange);
  };
}

function getNewsletterSnapshotForUser(email?: string | null): string | null {
  if (typeof window === "undefined") return null;
  const key = getStorageKeyForEmail(email);
  if (!key) return null;
  return localStorage.getItem(key);
}

function getNewsletterServerSnapshot(): string | null {
  return null;
}

export default function HomePage() {
  const { data: session, isPending: isSessionPending } = useSession();
  const userEmail = session?.user?.email?.trim().toLowerCase() || "";
  const isLoggedIn = Boolean(userEmail);

  const savedNewsletterEmail = useSyncExternalStore(
    subscribeNewsletter,
    () => getNewsletterSnapshotForUser(userEmail),
    getNewsletterServerSnapshot,
  );

  const [recentEvents, setRecentEvents] = useState<SocialEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [moments, setMoments] = useState<EventMomentItem[]>([]);
  const [loadingMoments, setLoadingMoments] = useState(true);

  const isSubscribed = isLoggedIn && savedNewsletterEmail === userEmail;
  const subscribedEmail = isSubscribed ? savedNewsletterEmail : null;
  const displayedEmail = isLoggedIn ? userEmail : "";

  useEffect(() => {
    let active = true;

    async function loadRecentEvents() {
      try {
        const res = await apiRequest<{ success: boolean; data: SocialEvent[] }>(
          "/api/events/recent",
        );
        if (active && Array.isArray(res.data)) {
          setRecentEvents(res.data.slice(0, 6));
        }
      } catch {
        if (active) {
          setRecentEvents([]);
        }
      } finally {
        if (active) {
          setLoadingEvents(false);
        }
      }
    }

    loadRecentEvents();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadMoments() {
      try {
        const res = await apiRequest<{
          success: boolean;
          data: EventMomentItem[];
        }>("/api/moments");
        if (active && Array.isArray(res.data)) {
          setMoments(res.data.slice(0, 3));
        }
      } catch {
        if (active) {
          setMoments([]);
        }
      } finally {
        if (active) {
          setLoadingMoments(false);
        }
      }
    }

    loadMoments();
    return () => {
      active = false;
    };
  }, []);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoggedIn || !userEmail) {
      toast.error("Please log in first to subscribe with your account email.");
      return;
    }

    const storageKey = getStorageKeyForEmail(userEmail);
    if (!storageKey) return;

    localStorage.setItem(storageKey, userEmail);
    window.dispatchEvent(new Event(NEWSLETTER_EVENT));
    toast.success(`Subscribed ${userEmail} to community service updates!`);
  };

  const displayGallery =
    moments.length > 0
      ? moments.map((m) => ({
          id: m._id,
          title: m.title,
          area: m.area,
          tag: m.tag,
          image:
            m.photos?.[0]?.url ||
            "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=900&q=80",
          photoCount: m.photos?.length || 0,
        }))
      : GALLERY_ITEMS.map((g) => ({
          id: g.title,
          title: g.title,
          area: g.area,
          tag: g.tag,
          image: g.image,
          photoCount: null as number | null,
        }));

  return (
    <div className="space-y-20 pb-16">
      {/* 1. Hero Banner */}
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-slate-200/60 via-background to-gray-100/80">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left: Clear Value Proposition & Actions */}
            <div className="space-y-6 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
                <Sprout className="h-3.5 w-3.5" />
                Community-Driven Social Action
              </span>

              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:leading-[1.12]">
                Turn Local Compassion Into Real Community Impact
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Discover nearby social service events, organize winter relief or
                tree plantation drives, and team up with neighbors to build
                stronger, cleaner communities.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Button asChild size="lg" className="shadow-sm">
                  <Link href="/events" className="gap-2">
                    Explore Upcoming Events
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="bg-background"
                >
                  <Link href="/create-event">Host an Event</Link>
                </Button>
              </div>
            </div>

            {/* Right: Single Clean Community Spotlight Card */}
            <div className="lg:col-span-5">
              <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 bg-card/95 p-0 shadow-md">
                <div className="relative h-52 w-full overflow-hidden bg-muted">
                  <Image
                    src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1000&q=80"
                    alt="Volunteers working together in the community"
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                    <span className="text-xs font-semibold uppercase tracking-wider text-white/90">
                      Neighborhood Drives
                    </span>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur-xs">
                      {recentEvents.length} Active
                    </span>
                  </div>
                </div>

                <CardContent className="space-y-4 p-5">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-foreground">
                      Join a Drive or Share Field Moments
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Sign up for upcoming initiatives or post up to 10 photos
                      from your latest community outreach.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/add-moment">Add Event Moments</Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link href="/gallery">Browse Gallery</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Features Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Built for Everyday Volunteers &amp; Organizers
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Simple tools to coordinate local initiatives without friction.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="flex h-full flex-col justify-between transition hover:border-primary/40 hover:shadow-sm"
              >
                <CardHeader className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg font-semibold">
                    {item.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. Recent Upcoming Events Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Recent Upcoming Events
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Next community service drives scheduled in your area.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/create-event">
                <Plus className="h-3.5 w-3.5" />
                Create Event
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/events" className="gap-1.5">
                View All Events
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {loadingEvents ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card
                key={idx}
                className="gap-0 overflow-hidden border-border/60 p-0"
              >
                <div className="h-52 w-full animate-pulse bg-muted" />
                <CardHeader className="space-y-2.5 p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded-md bg-muted" />
                  <div className="h-4 w-full animate-pulse rounded-md bg-muted" />
                  <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
                </CardHeader>
                <CardFooter className="border-t px-5 py-3.5">
                  <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : recentEvents.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-base font-medium text-foreground">
              No upcoming events scheduled yet.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Be the first to organize a local cleanup, plantation, or donation
              drive.
            </p>
            <Button asChild className="mt-4">
              <Link href="/create-event">Create First Event</Link>
            </Button>
          </Card>
        ) : (
          <div className={getAdaptiveGridClass(recentEvents.length)}>
            {recentEvents.map((event) => (
              <Card
                key={event._id}
                className="group flex h-full flex-col gap-0 overflow-hidden rounded-2xl border-border/70 bg-card p-0 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                {/* Cover Image with Category Pill & Subtle Bottom Scrim */}
                <div className="relative h-52 w-full overflow-hidden bg-muted">
                  <Image
                    src={event.thumbnailUrl}
                    alt={event.title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

                  <span className="absolute left-3.5 top-3.5 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary shadow-xs backdrop-blur-xs">
                    {event.eventType}
                  </span>

                  <span className="absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                    <Calendar className="h-3.5 w-3.5 text-primary-foreground/90" />
                    {formatEventDate(event.eventDate)}
                  </span>
                </div>

                {/* Title, Summary & Location */}
                <CardHeader className="flex-1 space-y-2.5 p-5">
                  <CardTitle className="line-clamp-1 text-lg font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                    {event.title}
                  </CardTitle>

                  {event.description && (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {event.description}
                    </p>
                  )}

                  <div className="space-y-1.5 pt-1 text-xs text-muted-foreground sm:text-sm">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 shrink-0 text-primary" />
                      <span className="line-clamp-1 font-medium text-foreground/85">
                        {event.location}
                      </span>
                    </p>
                    {(event.creatorName || event.creatorEmail) && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                        <span className="truncate">
                          Hosted by {event.creatorName || event.creatorEmail}
                        </span>
                      </p>
                    )}
                  </div>
                </CardHeader>

                {/* Action Footer */}
                <CardFooter className="border-t bg-muted/20 px-5 py-3.5">
                  <Button
                    asChild
                    variant="secondary"
                    className="w-full justify-between font-medium transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                  >
                    <Link href={`/events/${event._id}`}>
                      <span>View Event</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 4. Dynamic Community Moments Gallery Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Community Moments Gallery
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Snapshots from grassroots volunteer efforts across local
              neighborhoods.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline" size="sm">
              <Link href="/add-moment">Add Event Moments</Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="gap-1.5">
              <Link href="/gallery">
                Full Gallery
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {loadingMoments ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={idx} className="gap-0 overflow-hidden p-0">
                <div className="h-48 w-full animate-pulse bg-muted" />
                <CardHeader className="space-y-2 p-5">
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          <div className={getAdaptiveGridClass(displayGallery.length)}>
            {displayGallery.map((item) => (
              <Link
                key={item.id}
                href="/gallery"
                className="group block h-full"
              >
                <Card className="flex h-full flex-col gap-0 overflow-hidden p-0 transition hover:border-primary/40 hover:shadow-md">
                  <div className="relative h-48 w-full overflow-hidden bg-muted">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <CardHeader className="flex-1 space-y-1.5 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex w-fit items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        <Sparkles className="h-3 w-3" />
                        {item.tag}
                      </span>
                      {item.photoCount !== null && (
                        <span className="text-xs text-muted-foreground">
                          {item.photoCount}{" "}
                          {item.photoCount === 1 ? "photo" : "photos"}
                        </span>
                      )}
                    </div>
                    <CardTitle className="line-clamp-1 text-base font-semibold">
                      {item.title}
                    </CardTitle>
                    <p className="line-clamp-1 text-sm text-muted-foreground">
                      {item.area}
                    </p>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 5. Newsletter Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <CheckCircle2 className="h-4 w-4" />
                Weekly Digest
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Stay Updated on Local Service Drives
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Get alerts when new cleanups, winter clothing distributions, or
                volunteer opportunities open in your area.
              </p>
              {isSubscribed && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Subscribed as {subscribedEmail}
                </p>
              )}
              {!isSessionPending && !isLoggedIn && (
                <p className="text-xs text-muted-foreground">
                  Log in with your account to subscribe using your email.{" "}
                  <Link
                    href="/login?callbackUrl=/"
                    className="font-semibold text-primary underline underline-offset-4"
                  >
                    Log in
                  </Link>
                </p>
              )}
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
            >
              <Input
                type="email"
                placeholder={
                  isLoggedIn ? "Your account email" : "Log in to subscribe"
                }
                value={displayedEmail}
                readOnly
                disabled={!isLoggedIn || isSubscribed || isSessionPending}
                required
                className="bg-background disabled:cursor-not-allowed disabled:opacity-75"
              />
              <Button
                type="submit"
                disabled={!isLoggedIn || isSubscribed || isSessionPending}
                variant={isSubscribed ? "secondary" : "default"}
                className="shrink-0 disabled:opacity-90"
              >
                {isSubscribed
                  ? "Subscribed"
                  : isLoggedIn
                    ? "Subscribe"
                    : "Login Required"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}