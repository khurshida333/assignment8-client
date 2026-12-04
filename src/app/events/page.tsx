"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Calendar, MapPin, Search, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { SocialEvent } from "@/types/event";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const EVENT_TYPES = [
  "All",
  "Cleanup",
  "Plantation",
  "Donation",
  "Education",
  "Healthcare",
  "Other",
];

function formatDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Upcoming";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function UpcomingEventsPage() {
  const [events, setEvents] = useState<SocialEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchUpcomingEvents() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedType !== "All") {
          params.set("type", selectedType);
        }
        if (submittedSearch.trim()) {
          params.set("search", submittedSearch.trim());
        }

        const queryString = params.toString();
        const endpoint = queryString
          ? `/api/events?${queryString}`
          : "/api/events";
        const res = await apiRequest<{ success: boolean; data: SocialEvent[] }>(
          endpoint,
        );

        if (isMounted) {
          const now = new Date();
          const upcomingOnly = Array.isArray(res.data)
            ? res.data.filter((item) => new Date(item.eventDate) >= now)
            : [];
          setEvents(upcomingOnly);
        }
      } catch (err) {
        if (isMounted) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Failed to load upcoming events.",
          );
          setEvents([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchUpcomingEvents();
    return () => {
      isMounted = false;
    };
  }, [selectedType, submittedSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedSearch(searchQuery);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Upcoming Events
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Browse active community initiatives and join a local drive near you.
          </p>
        </div>

        <Button asChild>
          <Link href="/create-event">Create New Event</Link>
        </Button>
      </div>

      {/* Search & Category Filter */}
      <div className="mb-8 flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search events by title..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value === "") setSubmittedSearch("");
              }}
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {EVENT_TYPES.map((type) => {
            const active = selectedType === type;
            return (
              <Button
                key={type}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setSelectedType(type)}
              >
                {type}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Event Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="gap-0 overflow-hidden p-0">
              <div className="h-48 w-full animate-pulse bg-muted" />
              <CardHeader className="space-y-2 p-5">
                <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardFooter className="px-5 pb-5 pt-0">
                <div className="h-9 w-full animate-pulse rounded bg-muted" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : events.length === 0 ? (
        <Card className="p-12 text-center">
          <Sparkles className="mx-auto mb-3 h-8 w-8 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">
            No matching upcoming events
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your filter or create a new social service event.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedType("All");
                setSearchQuery("");
                setSubmittedSearch("");
              }}
            >
              Reset Filters
            </Button>
            <Button asChild>
              <Link href="/create-event">Create Event</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Card
              key={event._id}
              className="flex h-full flex-col gap-0 overflow-hidden p-0 transition hover:shadow-md"
            >
              <div className="relative h-48 w-full overflow-hidden bg-muted">
                <Image
                  src={event.thumbnailUrl}
                  alt={event.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>

              <CardHeader className="flex-1 space-y-2.5 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {event.eventType}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(event.eventDate)}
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

              <CardFooter className="px-5 pb-5 pt-0">
                <Button asChild className="w-full">
                  <Link href={`/events/${event._id}`}>View Event</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}