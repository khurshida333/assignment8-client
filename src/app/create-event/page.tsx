"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, Loader2 } from "lucide-react";
import { RouteGuard } from "@/components/ui/RouteGuard";
import { useSession } from "@/lib/auth-client";
import {
  apiRequest,
  exchangeSessionForJwt,
  getStoredJwt,
} from "@/lib/api-client";
import { isValidUrl } from "@/lib/validators";
import type { EventCategory } from "@/types/event";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const EVENT_CATEGORIES: EventCategory[] = [
  "Cleanup",
  "Plantation",
  "Donation",
  "Education",
  "Healthcare",
  "Other",
];

function getMinFutureDateTimeLocal(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setSeconds(0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(
    tomorrow.getDate()
  )}T${pad(tomorrow.getHours())}:${pad(tomorrow.getMinutes())}`;
}

export default function CreateEventPage() {
  return (
    <RouteGuard>
      <CreateEventForm />
    </RouteGuard>
  );
}

function CreateEventForm() {
  const router = useRouter();
  const { data: session } = useSession();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<EventCategory>("Cleanup");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedLocation = location.trim();
    const trimmedThumbnail = thumbnailUrl.trim();
    const userEmail = session?.user?.email?.trim();

    if (!userEmail) {
      toast.error("User email not found. Please log in again.");
      return;
    }

    if (trimmedTitle.length < 4) {
      toast.error("Event title must be at least 4 characters long.");
      return;
    }

    if (trimmedDescription.length < 15) {
      toast.error("Description must be at least 15 characters long.");
      return;
    }

    if (!trimmedLocation || trimmedLocation.length < 3) {
      toast.error("Please enter a valid event location.");
      return;
    }

    if (!isValidUrl(trimmedThumbnail)) {
      toast.error("Please enter a valid http or https thumbnail image URL.");
      return;
    }

    const selectedDate = new Date(eventDate);
    if (!eventDate || Number.isNaN(selectedDate.getTime())) {
      toast.error("Please choose a valid event date and time.");
      return;
    }

    if (selectedDate.getTime() <= Date.now()) {
      toast.error("Event date must be in the future. Past dates are not allowed.");
      return;
    }

    setSubmitting(true);
    try {
      let token = getStoredJwt();
      if (!token) {
        token = await exchangeSessionForJwt(userEmail, session?.user?.name);
      }

      if (!token) {
        toast.error("Unable to verify session token. Please log in again.");
        router.push("/login?callbackUrl=%2Fcreate-event");
        return;
      }

      await apiRequest("/api/events", {
        method: "POST",
        requiresAuth: true,
        body: JSON.stringify({
          title: trimmedTitle,
          description: trimmedDescription,
          eventType,
          thumbnailUrl: trimmedThumbnail,
          location: trimmedLocation,
          eventDate: selectedDate.toISOString(),
          creatorEmail: userEmail,
          creatorName: session?.user?.name || "Volunteer Organizer",
        }),
      });

      toast.success("Event created successfully!");
      router.push("/events");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create event."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="shadow-md">
        <CardHeader className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <CalendarPlus className="h-6 w-6 text-primary" />
            Create Social Service Event
          </CardTitle>
          <CardDescription>
            Schedule a future community event. Past dates cannot be selected.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">Event Title</Label>
              <Input
                id="title"
                type="text"
                placeholder="e.g., Winter Clothes Distribution – Mirpur 10, Dhaka"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="eventType">Event Type</Label>
                <select
                  id="eventType"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventCategory)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {EVENT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="eventDate">Event Date &amp; Time (Future Only)</Label>
                <Input
                  id="eventDate"
                  type="datetime-local"
                  min={getMinFutureDateTimeLocal()}
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                type="text"
                placeholder="e.g., Mohammadpur, Dhaka"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbnailUrl">Thumbnail Image URL</Label>
              <Input
                id="thumbnailUrl"
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                rows={4}
                placeholder="Describe the goal, meeting point, supplies needed, and how volunteers can help..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                required
              />
            </div>

            <div className="rounded-md bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
              Organizer Email:{" "}
              <span className="font-medium text-foreground">
                {session?.user?.email || "Loading..."}
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/events")}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Event
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}