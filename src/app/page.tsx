"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  HandHeart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sprout,
  Users,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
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

export default function HomePage() {
  const [recentEvents, setRecentEvents] = useState<SocialEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState("");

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

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) {
      toast.error("Please enter an email address.");
      return;
    }
    toast.success("Subscribed to community service updates!");
    setNewsletterEmail("");
  };

  return (
    <div className="space-y-20 pb-16">
      {/* 1. Hero Banner */}
      <section className="border-b bg-gradient-to-b from-primary/10 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3.5 py-1 text-xs font-medium text-primary shadow-sm">
              <Sprout className="h-3.5 w-3.5" />
              Community-Driven Social Action
            </span>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Turn Local Compassion Into Real Community Impact
            </h1>

            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              Discover nearby social service events, organize winter relief or
              tree plantation drives, and team up with neighbors to build
              stronger, cleaner communities.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/events" className="gap-2">
                  Explore Upcoming Events
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/create-event">Host an Event</Link>
              </Button>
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
                className="flex h-full flex-col justify-between"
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

      {/* 3. Recent Upcoming Events Section (up to 6 from MongoDB) */}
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
          <Button asChild variant="ghost" className="self-start sm:self-auto">
            <Link href="/events" className="gap-1.5">
              View All Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {loadingEvents ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="overflow-hidden">
                <div className="h-48 w-full animate-pulse bg-muted" />
                <CardHeader className="space-y-2">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
                </CardHeader>
                <CardFooter>
                  <div className="h-9 w-full animate-pulse rounded bg-muted" />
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
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recentEvents.map((event) => (
              <Card
                key={event._id}
                className="flex h-full flex-col overflow-hidden transition hover:shadow-md"
              >
                <div className="h-48 w-full overflow-hidden bg-muted">
                  <Image
                    src={event.thumbnailUrl}
                    alt={event.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>

                <CardHeader className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      {event.eventType}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatEventDate(event.eventDate)}
                    </span>
                  </div>

                  <CardTitle className="line-clamp-1 text-lg font-semibold">
                    {event.title}
                  </CardTitle>

                  <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0 text-primary" />
                    <span className="line-clamp-1">{event.location}</span>
                  </p>
                </CardHeader>

                <CardFooter className="pt-0">
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/events/${event._id}`}>View Event</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 4. Static Gallery Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Community Moments Gallery
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Snapshots from grassroots volunteer efforts across local
            neighborhoods.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {GALLERY_ITEMS.map((item) => (
            <Card
              key={item.title}
              className="flex h-full flex-col overflow-hidden"
            >
              <div className="relative h-48 w-full overflow-hidden bg-muted">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>
              <CardHeader className="flex-1 space-y-1.5">
                <span className="inline-flex w-fit items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                  <Sparkles className="h-3 w-3" />
                  {item.tag}
                </span>
                <CardTitle className="text-base font-semibold">
                  {item.title}
                </CardTitle>
                <p className="text-sm text-muted-foreground">{item.area}</p>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* 5. Newsletter Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="bg-primary/5 border-primary/20">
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
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
            >
              <Input
                type="email"
                placeholder="Enter your email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="bg-background"
              />
              <Button type="submit" className="shrink-0">
                Subscribe
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
