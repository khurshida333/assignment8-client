"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { RouteGuard } from "@/components/ui/RouteGuard";
import { useSession } from "@/lib/auth-client";
import {
  apiRequest,
  exchangeSessionForJwt,
  getStoredJwt,
} from "@/lib/api-client";
import { isValidUrl } from "@/lib/validators";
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

const MAX_PHOTOS = 10;
const MOMENT_TAGS = [
  "Cleanup",
  "Plantation",
  "Donation",
  "Education",
  "Healthcare",
  "Community",
];

interface PhotoInput {
  url: string;
  caption: string;
}

export default function AddMomentPage() {
  return (
    <RouteGuard>
      <AddMomentForm />
    </RouteGuard>
  );
}

function AddMomentForm() {
  const router = useRouter();
  const { data: session } = useSession();

  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("Cleanup");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<PhotoInput[]>([{ url: "", caption: "" }]);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setTag("Cleanup");
    setArea("");
    setDescription("");
    setPhotos([{ url: "", caption: "" }]);
    try {
      window.localStorage.removeItem("letshelp_add_moment_draft_v1");
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddPhotoRow = () => {
    if (photos.length >= MAX_PHOTOS) {
      toast.error(`You can add up to ${MAX_PHOTOS} photos per moment.`);
      return;
    }
    setPhotos((prev) => [...prev, { url: "", caption: "" }]);
  };

  const handleRemovePhotoRow = (index: number) => {
    if (photos.length <= 1) return;
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handlePhotoChange = (
    index: number,
    field: keyof PhotoInput,
    value: string
  ) => {
    setPhotos((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const userEmail = session?.user?.email?.trim();
    if (!userEmail) {
      toast.error("Please log in first.");
      return;
    }

    if (title.trim().length < 3) {
      toast.error("Please enter a moment title (at least 3 characters).");
      return;
    }

    if (area.trim().length < 2) {
      toast.error("Please enter the neighborhood or area.");
      return;
    }

    if (photos.length > MAX_PHOTOS) {
      toast.error(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    const cleanedPhotos = photos.map((p) => ({
      url: p.url.trim(),
      caption: p.caption.trim(),
    }));

    if (
      cleanedPhotos.some((p) => !p.url || !isValidUrl(p.url))
    ) {
      toast.error("Please enter a valid http/https image URL for every photo row.");
      return;
    }

    setSubmitting(true);
    try {
      let token = getStoredJwt();
      if (!token) {
        token = await exchangeSessionForJwt(userEmail, session?.user?.name);
      }

      if (!token) {
        toast.error("Session token missing. Please log in again.");
        router.push("/login?callbackUrl=%2Fadd-moment");
        return;
      }

      await apiRequest("/api/moments", {
        method: "POST",
        requiresAuth: true,
        body: JSON.stringify({
          title: title.trim(),
          tag,
          area: area.trim(),
          description: description.trim(),
          photos: cleanedPhotos,
          creatorName: session?.user?.name || "Community Volunteer",
        }),
      });

      resetForm();
      toast.success("Event moment published to the gallery!");
      router.push("/gallery");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save moment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl font-bold">
            <Camera className="h-6 w-6 text-primary" />
            Add Event Moments
          </CardTitle>
          <CardDescription>
            Share highlights from a community drive with up to {MAX_PHOTOS} photos.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="moment-title">Moment Title</Label>
              <Input
                id="moment-title"
                autoComplete="off"
                placeholder="e.g., Riverside Clean-Up & Tree Planting"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="moment-tag">Category Tag</Label>
                <select
                  id="moment-tag"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {MOMENT_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="moment-area">Area / Location</Label>
                <Input
                  id="moment-area"
                  autoComplete="off"
                  placeholder="e.g., Mirpur & Local Wards"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="moment-desc">Short Summary (Optional)</Label>
              <textarea
                id="moment-desc"
                rows={3}
                autoComplete="off"
                placeholder="What happened during the event?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            {/* Dynamic Photo Rows (1 to 10) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>
                  Photos ({photos.length}/{MAX_PHOTOS})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddPhotoRow}
                  disabled={photos.length >= MAX_PHOTOS}
                  className="gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  Add Photo
                </Button>
              </div>

              <div className="space-y-3">
                {photos.map((photo, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="sm:col-span-6">
                      <Input
                        type="url"
                        autoComplete="off"
                        placeholder={`Photo #${index + 1} URL (https://...)`}
                        value={photo.url}
                        onChange={(e) =>
                          handlePhotoChange(index, "url", e.target.value)
                        }
                        required
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        type="text"
                        autoComplete="off"
                        placeholder="Caption (optional)"
                        value={photo.caption}
                        onChange={(e) =>
                          handlePhotoChange(index, "caption", e.target.value)
                        }
                      />
                    </div>
                    <div className="flex justify-end sm:col-span-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemovePhotoRow(index)}
                        disabled={photos.length <= 1}
                        aria-label={`Remove photo ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={resetForm}
                disabled={submitting}
                className="gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                Clear
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/gallery")}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Publish Moment
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}