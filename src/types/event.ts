export type EventCategory =
  | "Cleanup"
  | "Plantation"
  | "Donation"
  | "Education"
  | "Healthcare"
  | "Other";

export interface SocialEvent {
  _id: string;
  title: string;
  description: string;
  eventType: EventCategory;
  thumbnailUrl: string;
  location: string;
  eventDate: string;
  creatorEmail: string;
  creatorName: string;
  createdAt?: string;
}