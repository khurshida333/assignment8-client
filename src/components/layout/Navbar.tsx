"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ChevronDown,
  HeartHandshake,
  ListChecks,
  LogOut,
  PlusCircle,
  User as UserIcon,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import {
  clearStoredJwt,
  exchangeSessionForJwt,
  getStoredJwt,
} from "@/lib/api-client";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);

  const user = session?.user;
  const displayName = user?.name || "Volunteer";

  // Automatically sync JWT for OAuth/Google logins or page reloads
  useEffect(() => {
    if (user?.email && !getStoredJwt()) {
      exchangeSessionForJwt(user.email, user.name || "Volunteer");
    }
  }, [user?.email, user?.name]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      clearStoredJwt();
      toast.success("Logged out successfully.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* App Logo / Name */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-foreground"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <HeartHandshake className="h-5 w-5" />
          </span>
          <span>LetsHelp</span>
        </Link>

        {/* Navigation & Auth Actions */}
        <nav className="flex items-center gap-2 sm:gap-4" aria-label="Main Navigation">
          <Link
            href="/events"
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              pathname === "/events"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            Upcoming Events
          </Link>

          <ThemeToggle />

          {isPending ? (
            <div className="h-9 w-20 animate-pulse rounded-md bg-muted" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    title={displayName}
                    aria-label={`Account menu for ${displayName}`}
                    className="group relative flex items-center gap-1.5 rounded-full border p-0.5 pr-2 transition hover:border-primary focus:outline-none"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.image || ""} alt={displayName} />
                      <AvatarFallback>
                        <UserIcon className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>

                    {/* Display name revealed on hover */}
                    <span className="pointer-events-none absolute -bottom-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md border transition-opacity group-hover:opacity-100">
                      {displayName}
                    </span>

                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="truncate">
                    {displayName}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/create-event" className="flex items-center gap-2 cursor-pointer">
                      <PlusCircle className="h-4 w-4" />
                      Create Event
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/manage-events" className="flex items-center gap-2 cursor-pointer">
                      <ListChecks className="h-4 w-4" />
                      Manage Events
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/joined-events" className="flex items-center gap-2 cursor-pointer">
                      <HeartHandshake className="h-4 w-4" />
                      Joined Events
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                disabled={loggingOut}
                className="gap-1.5"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">Login</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
