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

function navLinkClass(active: boolean) {
  return `inline-flex items-center gap-1.5 px-1.5 py-1 text-sm transition-colors underline-offset-4 ${
    active
      ? "font-bold text-primary underline decoration-primary decoration-2"
      : "font-medium text-foreground/80 hover:text-foreground hover:underline"
  }`;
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
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md backdrop-saturate-150 supports-[backdrop-filter]:bg-background/75">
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
          className="flex items-center gap-3 sm:gap-5"
          aria-label="Main Navigation"
        >
          {user && (
            <>
              <Link
                href="/"
                aria-current={homeActive ? "page" : undefined}
                className={navLinkClass(homeActive)}
              >
                <Home className="h-4 w-4 shrink-0" />
                <span>Home</span>
              </Link>

              <Link
                href="/gallery"
                aria-current={galleryActive ? "page" : undefined}
                className={navLinkClass(galleryActive)}
              >
                <Images className="h-4 w-4 shrink-0" />
                <span>Gallery</span>
              </Link>

              <Link
                href="/manage-events"
                aria-current={manageEventsActive ? "page" : undefined}
                className={navLinkClass(manageEventsActive)}
              >
                <ListChecks className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Manage Events</span>
              </Link>
            </>
          )}

          <Link
            href="/events"
            aria-current={eventsActive ? "page" : undefined}
            className={navLinkClass(eventsActive)}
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
                    className="group relative flex items-center gap-1.5 rounded-full border border-border/80 bg-background/90 p-0.5 pr-2 shadow-2xs transition hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.image || ""} alt={displayName} />
                      <AvatarFallback>
                        <UserIcon className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>

                    {/* Display name revealed on hover */}
                    <span className="pointer-events-none absolute right-0 top-11 z-50 whitespace-nowrap rounded-md border bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                      {displayName}
                    </span>

                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="z-50 w-56 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
                >
                  <DropdownMenuLabel className="truncate px-2.5 py-1.5 text-xs font-semibold text-foreground">
                    {displayName}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="rounded-lg">
                    <Link
                      href="/create-event"
                      aria-current={
                        isRouteActive(pathname, "/create-event")
                          ? "page"
                          : undefined
                      }
                      className="flex cursor-pointer items-center gap-2 px-2.5 py-2 text-sm"
                    >
                      <PlusCircle className="h-4 w-4 text-primary" />
                      Create Event
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-lg">
                    <Link
                      href="/manage-events"
                      aria-current={
                        isRouteActive(pathname, "/manage-events")
                          ? "page"
                          : undefined
                      }
                      className="flex cursor-pointer items-center gap-2 px-2.5 py-2 text-sm"
                    >
                      <ListChecks className="h-4 w-4 text-primary" />
                      Manage Events
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-lg">
                    <Link
                      href="/joined-events"
                      aria-current={
                        isRouteActive(pathname, "/joined-events")
                          ? "page"
                          : undefined
                      }
                      className="flex cursor-pointer items-center gap-2 px-2.5 py-2 text-sm"
                    >
                      <HeartHandshake className="h-4 w-4 text-primary" />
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
                className="gap-1.5 bg-background/90"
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
                className={!loginActive ? "bg-background/60" : undefined}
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