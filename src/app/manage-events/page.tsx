"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  Calendar,
  Edit3,
  Loader2,
  MapPin,
  PlusCircle,
  Trash2,
  X,
} from "lucide-react";
import { RouteGuard } from "@/components/ui/RouteGuard";
import { useSession } from "@/lib/auth-client";
import {
  apiRequest,
  exchangeSessionForJwt,
  getStoredJwt,
} from "@/lib/api-client";
import { isValidUrl } from "@/lib/validators";
import type { EventCategory, SocialEvent } from "@/types/event";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card,
  CardContent,
  CardFooter,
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

function toDateTimeLocalValue(isoOrDate: string): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ManageEventsPage() {
  return (
    <RouteGuard>
      <ManageEventsContent />
    </RouteGuard>
  );
}

function ManageEventsContent() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email?.toLowerCase() || "";

  const [myEvents, setMyEvents] = useState<SocialEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SocialEvent | null>(null);

  // Edit state
  const [editingEvent, setEditingEvent] = useState<SocialEvent | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editType, setEditType] = useState<EventCategory>("Cleanup");
  const [editThumbnail, setEditThumbnail] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDate, setEditDate] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const ensureJwtToken = async (): Promise<string | null> => {
    let token = getStoredJwt();
    if (!token && session?.user?.email) {
      token = await exchangeSessionForJwt(
        session.user.email,
        session.user.name,
      );
    }
    return token;
  };

  useEffect(() => {
    if (!userEmail) return;

    let active = true;

    async function fetchMyEvents() {
      setLoading(true);
      try {
        const token = await ensureJwtToken();
        if (!token) {
          if (active) {
            toast.error("Session token missing. Please log in again.");
            setMyEvents([]);
          }
          return;
        }

        const res = await apiRequest<{ success: boolean; data: SocialEvent[] }>(
          "/api/events/mine",
          { requiresAuth: true },
        );
        if (!active) return;

        setMyEvents(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        if (!active) return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load your events.",
        );
        setMyEvents([]);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMyEvents();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userEmail, session?.user?.email, session?.user?.name]);

  const openEditModal = (event: SocialEvent) => {
    setEditingEvent(event);
    setEditTitle(event.title);
    setEditDescription(event.description);
    setEditType(event.eventType);
    setEditThumbnail(event.thumbnailUrl);
    setEditLocation(event.location);
    setEditDate(toDateTimeLocalValue(event.eventDate));
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;

    if (editingEvent.creatorEmail?.toLowerCase() !== userEmail) {
      toast.error("You can only update events that you created.");
      return;
    }

    if (editTitle.trim().length < 4) {
      toast.error("Title must be at least 4 characters long.");
      return;
    }

    if (editDescription.trim().length < 15) {
      toast.error("Description must be at least 15 characters long.");
      return;
    }

    if (editLocation.trim().length < 3) {
      toast.error("Please provide a valid location.");
      return;
    }

    if (!isValidUrl(editThumbnail.trim())) {
      toast.error("Please enter a valid http or https thumbnail URL.");
      return;
    }

    const parsedDate = new Date(editDate);
    if (!editDate || Number.isNaN(parsedDate.getTime())) {
      toast.error("Please select a valid event date.");
      return;
    }

    // Keep the existing date untouched when editing other fields, but require
    // any newly selected or changed date to be in the future.
    const originalDateValue = toDateTimeLocalValue(editingEvent.eventDate);
    const dateChanged = editDate !== originalDateValue;

    if (dateChanged && parsedDate.getTime() <= Date.now()) {
      toast.error("Updated event date must be in the future.");
      return;
    }

    setSavingEdit(true);
    try {
      const token = await ensureJwtToken();
      if (!token) {
        toast.error("Session expired. Please log in again.");
        return;
      }

      const res = await apiRequest<{ success: boolean; data?: SocialEvent }>(
        `/api/events/${editingEvent._id}`,
        {
          method: "PATCH",
          requiresAuth: true,
          body: JSON.stringify({
            title: editTitle.trim(),
            description: editDescription.trim(),
            eventType: editType,
            thumbnailUrl: editThumbnail.trim(),
            location: editLocation.trim(),
            eventDate: parsedDate.toISOString(),
            creatorEmail: session?.user?.email,
          }),
        },
      );

      setMyEvents((prev) =>
        prev.map((item) =>
          item._id === editingEvent._id
            ? res.data || {
                ...item,
                title: editTitle.trim(),
                description: editDescription.trim(),
                eventType: editType,
                thumbnailUrl: editThumbnail.trim(),
                location: editLocation.trim(),
                eventDate: parsedDate.toISOString(),
              }
            : item,
        ),
      );

      toast.success("Event updated successfully!");
      setEditingEvent(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update event.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteEvent = async (event: SocialEvent) => {
    if (event.creatorEmail?.toLowerCase() !== userEmail) {
      toast.error("You can only delete events that you created.");
      return;
    }

    setDeletingId(event._id);
    try {
      const token = await ensureJwtToken();
      if (!token) {
        toast.error("Session expired. Please log in again.");
        return;
      }

      await apiRequest(`/api/events/${event._id}`, {
        method: "DELETE",
        requiresAuth: true,
      });

      setMyEvents((prev) => prev.filter((item) => item._id !== event._id));
      setPendingDelete(null);
      toast.success("Event deleted.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete event.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Manage Your Events
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Update details or remove social service events created under{" "}
            <span className="font-medium text-foreground">{userEmail}</span>.
          </p>
        </div>

        <Button asChild className="gap-2 self-start sm:self-auto">
          <Link href="/create-event">
            <PlusCircle className="h-4 w-4" />
            Create Event
          </Link>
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
      ) : myEvents.length === 0 ? (
        <Card className="gap-2 p-12 text-center">
          <h2 className="text-lg font-semibold text-foreground">
            You haven&apos;t created any events yet
          </h2>
          <p className="text-sm text-muted-foreground">
            Start a local initiative and manage it right here.
          </p>
          <div className="mt-3">
            <Button asChild>
              <Link href="/create-event">Create Your First Event</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {myEvents.map((event) => (
            <Card
              key={event._id}
              className="flex h-full flex-col gap-0 overflow-hidden p-0 transition hover:shadow-md"
            >
              <div className="relative h-44 w-full overflow-hidden bg-muted">
                <Image
                  src={event.thumbnailUrl}
                  alt={event.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>

              <CardHeader className="flex-1 space-y-2 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {event.eventType}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDisplayDate(event.eventDate)}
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

              <CardFooter className="grid grid-cols-2 gap-2.5 border-0 bg-transparent px-5 pb-5 pt-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openEditModal(event)}
                  className="gap-1.5"
                >
                  <Edit3 className="h-4 w-4" />
                  Update
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setPendingDelete(event)}
                  disabled={deletingId === event._id}
                  className="gap-1.5"
                >
                  {deletingId === event._id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Delete
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Update Event Modal */}
      {editingEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="update-event-title"
        >
          <Card className="max-h-[90vh] w-full max-w-xl overflow-y-auto border-border bg-white text-foreground shadow-2xl dark:bg-zinc-950">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-white dark:bg-zinc-950">
              <CardTitle
                id="update-event-title"
                className="text-xl font-bold text-foreground"
              >
                Update Event
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setEditingEvent(null)}
                aria-label="Close update modal"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="bg-white pt-5 dark:bg-zinc-950">
              <form onSubmit={handleUpdateEvent} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-title">Event Title</Label>
                  <Input
                    id="edit-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="bg-background text-foreground"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-type">Event Type</Label>
                    <select
                      id="edit-type"
                      value={editType}
                      onChange={(e) =>
                        setEditType(e.target.value as EventCategory)
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                    >
                      {EVENT_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-date">Event Date &amp; Time</Label>
                    <Input
                      id="edit-date"
                      type="datetime-local"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="bg-background text-foreground"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-location">Location</Label>
                  <Input
                    id="edit-location"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="bg-background text-foreground"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-thumbnail">Thumbnail Image URL</Label>
                  <Input
                    id="edit-thumbnail"
                    type="url"
                    value={editThumbnail}
                    onChange={(e) => setEditThumbnail(e.target.value)}
                    className="bg-background text-foreground"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-description">Description</Label>
                  <textarea
                    id="edit-description"
                    rows={4}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingEvent(null)}
                    disabled={savingEdit}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={savingEdit} className="gap-2">
                    {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && deletingId === null) {
            setPendingDelete(null);
          }
        }}
      >
        <AlertDialogContent className="border-border bg-white text-foreground shadow-2xl dark:bg-zinc-950 sm:max-w-md">
          <AlertDialogHeader className="space-y-2">
            <AlertDialogTitle className="text-lg font-bold text-foreground">
              Delete this event?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {pendingDelete
                ? `"${pendingDelete.title}" will be permanently removed. This action cannot be undone.`
                : "This event will be permanently removed."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-2 gap-2 sm:gap-2">
            <AlertDialogCancel
              disabled={deletingId !== null}
              className="border-input bg-background text-foreground hover:bg-accent"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingId !== null || !pendingDelete}
              onClick={() => {
                if (pendingDelete) {
                  handleDeleteEvent(pendingDelete);
                }
              }}
              className="bg-red-600 font-medium text-white shadow-xs hover:bg-red-700 focus-visible:ring-red-600"
            >
              {deletingId !== null ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Event"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
