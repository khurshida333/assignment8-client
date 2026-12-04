"use client";

import { useState } from "react";
import Link from "next/link";
import { HeartHandshake, Mail, MapPin } from "lucide-react";
import Image from "next/image";

interface FooterProps {
  year?: number;
}

export function Footer({ year = 2026 }: FooterProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <footer className="border-t bg-muted/40 text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Brand Column */}
          <div className="space-y-3">
            <Link
              href="/"
              className="relative z-10 flex cursor-pointer items-center gap-2.5 text-xl font-bold tracking-tight text-foreground"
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
            <p className="text-sm leading-relaxed text-muted-foreground">
              Connecting local volunteers to organize and join cleanups, tree
              plantations, winter clothing drives, and community support events.
            </p>
          </div>

          {/* Navigation Column */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/"
                  className="hover:text-foreground transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/events"
                  className="hover:text-foreground transition-colors"
                >
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link
                  href="/create-event"
                  className="hover:text-foreground transition-colors"
                >
                  Create Event
                </Link>
              </li>
              <li>
                <Link
                  href="/joined-events"
                  className="hover:text-foreground transition-colors"
                >
                  Joined Events
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & X Social Column */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Connect
            </h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary shrink-0" />
                Community Action Network
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary shrink-0" />
                contact@letshelp.org
              </p>
            </div>
            <div className="pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Follow LetsHelp on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-foreground transition hover:bg-accent"
              >
                {/* X Logo */}
                <svg
                  className="h-4 w-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {year} LetsHelp. All rights reserved.</p>
          <p>
            Built for local social development &amp; volunteer coordination.
          </p>
        </div>
      </div>
    </footer>
  );
}
