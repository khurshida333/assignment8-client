"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  ChevronDown,
  HeartHandshake,
  Home,
  Images,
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

function isRouteActive(
  pathname: string,
  href: string,
  exact = false
): boolean {
  if (href === "/") return pathname === "/";
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoError, setLogoError] = useState(false);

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

  const homeActive = isRouteActive(pathname, "/", true);
  const galleryActive = isRouteActive(pathname, "/gallery");
  const eventsActive = isRouteActive(pathname, "/events");
  const manageEventsActive = isRouteActive(pathname, "/manage-events");
  const loginActive = isRouteActive(pathname, "/login");
  const registerActive = isRouteActive(pathname, "/register");

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* App Logo / Name */}
        <Link
          href="/"
          aria-current={homeActive ? "page" : undefined}
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-foreground"
        >
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border bg-white p-1 shadow-2xs">
            {!logoError ? (
              <Image
                src="/logo.png"
                alt="LetsHelp Logo"
                width={36}
                height={36}
                priority
                onError={() => setLogoError(true)}
                className="h-full w-full rounded-full object-contain"
              />
            ) : (
              <HeartHandshake className="h-5 w-5 text-primary" />
            )}
          </span>
          <span>LetsHelp</span>
        </Link>

        {/* Navigation & Auth Actions */}
        <nav
          className="flex items-center gap-1.5 sm:gap-2.5"
          aria-label="Main Navigation"
        >
          {user && (
            <>
              <Link
                href="/gallery"
                aria-current={galleryActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  galleryActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Images className="h-4 w-4 shrink-0" />
                <span>Gallery</span>
              </Link>

              <Link
                href="/"
                aria-current={homeActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  homeActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Home className="h-4 w-4 shrink-0" />
                <span>Home</span>
              </Link>

              <Link
                href="/manage-events"
                aria-current={manageEventsActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  manageEventsActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <ListChecks className="h-4 w-4 shrink-0" />
                <span>Manage Events</span>
              </Link>
            </>
          )}

          <Link
            href="/events"
            aria-current={eventsActive ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              eventsActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-4 w-4 shrink-0" />
            <span>Upcoming Events</span>
          </Link>

          <ThemeToggle />

          {isPending ? (
            <div className="h-9 w-24 animate-pulse rounded-md bg-muted" />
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
                    <span className="pointer-events-none absolute -bottom-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100">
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
                    <Link
                      href="/create-event"
                      aria-current={
                        isRouteActive(pathname, "/create-event")
                          ? "page"
                          : undefined
                      }
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <PlusCircle className="h-4 w-4" />
                      Create Event
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/manage-events"
                      aria-current={
                        isRouteActive(pathname, "/manage-events")
                          ? "page"
                          : undefined
                      }
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <ListChecks className="h-4 w-4" />
                      Manage Events
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/joined-events"
                      aria-current={
                        isRouteActive(pathname, "/joined-events")
                          ? "page"
                          : undefined
                      }
                      className="flex cursor-pointer items-center gap-2"
                    >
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
            <div className="flex items-center gap-2">
              <Button
                asChild
                variant={loginActive ? "outline" : "ghost"}
                size="sm"
              >
                <Link
                  href="/login"
                  aria-current={loginActive ? "page" : undefined}
                >
                  Login
                </Link>
              </Button>
              <Button
                asChild
                variant={registerActive ? "outline" : "default"}
                size="sm"
              >
                <Link
                  href="/register"
                  aria-current={registerActive ? "page" : undefined}
                >
                  Sign Up
                </Link>
              </Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}