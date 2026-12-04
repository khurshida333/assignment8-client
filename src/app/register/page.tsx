"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HeartHandshake,
  Loader2,
  User,
  XCircle,
} from "lucide-react";
import { signUp } from "@/lib/auth-client";
import { exchangeSessionForJwt } from "@/lib/api-client";
import { validatePassword, isValidUrl } from "@/lib/validators";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackParam = searchParams.get("callbackUrl");
  const destination =
    callbackParam && callbackParam.startsWith("/") ? callbackParam : "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const hasMinLength = password.length >= 6;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);

  // Helper to generate initials for the AvatarFallback
  const getInitials = (fullName: string) => {
    const trimmed = fullName.trim();
    if (!trimmed) return null;
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) return parts[0][0]?.toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter your full name.");
      return;
    }

    if (!photoURL.trim() || !isValidUrl(photoURL.trim())) {
      toast.error("Please provide a valid profile photo URL (http/https).");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: photoURL.trim(),
      });

      if (error) {
        toast.error(error.message || "Registration failed. Please try again.");
        return;
      }

      // Exchange verified BetterAuth session for your Express API JWT
      const userEmail = data?.user?.email || email.trim();
      const userName = data?.user?.name || name.trim();
      await exchangeSessionForJwt(userEmail, userName);

      toast.success("Account created! Welcome to the community.");
      router.push(destination);
      router.refresh();
    } catch {
      toast.error("Something went wrong during registration.");
    } finally {
      setLoading(false);
    }
  };

  const loginHref =
    destination !== "/"
      ? `/login?callbackUrl=${encodeURIComponent(destination)}`
      : "/login";

  return (
    <section className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#e7ecea] px-4 py-12 dark:bg-[#111514]">
      <div
        className="w-full max-w-md border border-black/10 bg-[#f8faf9] px-8 py-10 shadow-[0_20px_45px_rgba(15,23,42,0.12)] dark:border-white/10 dark:bg-[#181e1c]"
        style={{
          borderTopLeftRadius: "0.65rem",
          borderTopRightRadius: "5.5rem",
          borderBottomRightRadius: "0.65rem",
          borderBottomLeftRadius: "5.5rem",
        }}
      >
        {/* Circular Logo + Brand Title */}
        <div className="mb-7 flex flex-col items-center justify-center">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-black/10 bg-white p-2.5 shadow-sm dark:border-white/15 dark:bg-[#111514]">
            {!logoError ? (
              <Image
                src="/logo.png"
                alt="LetsHelp Logo"
                width={64}
                height={64}
                priority
                onError={() => setLogoError(true)}
                className="h-full w-full rounded-full object-contain"
              />
            ) : (
              <HeartHandshake className="h-9 w-9 text-[#18221f] dark:text-[#a7f3d0]" />
            )}
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            LetsHelp
          </h1>
          <p className="mt-0.5 text-xs text-[#4b5563] dark:text-[#9ca3af]">
            Create your volunteer account
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="name"
              className="text-xs font-medium text-[#374151] dark:text-[#d1d5db]"
            >
              Full Name
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g., Khurshida Akter"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 rounded-xl border-black/15 bg-white px-4 text-sm text-[#111827] placeholder:text-[#9ca3af] dark:border-white/15 dark:bg-[#111514] dark:text-white"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              className="text-xs font-medium text-[#374151] dark:text-[#d1d5db]"
            >
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl border-black/15 bg-white px-4 text-sm text-[#111827] placeholder:text-[#9ca3af] dark:border-white/15 dark:bg-[#111514] dark:text-white"
              required
            />
          </div>

          {/* Photo URL Input with Live Avatar Preview */}
          <div className="space-y-1.5">
            <Label
              htmlFor="photoURL"
              className="text-xs font-medium text-[#374151] dark:text-[#d1d5db]"
            >
              Photo URL
            </Label>
            <div className="flex items-center gap-3">
              <Avatar className="h-11 w-11 shrink-0 border border-black/15 bg-white dark:border-white/15 dark:bg-[#111514]">
                {!avatarError && photoURL.trim() ? (
                  <AvatarImage
                    src={photoURL.trim()}
                    alt={name || "Profile preview"}
                    onError={() => setAvatarError(true)}
                    className="object-cover"
                  />
                ) : null}
                <AvatarFallback className="bg-white text-xs font-medium text-[#4b5563] dark:bg-[#111514] dark:text-[#d1d5db]">
                  {getInitials(name) || <User className="h-4 w-4" />}
                </AvatarFallback>
              </Avatar>

              <Input
                id="photoURL"
                type="url"
                placeholder="https://example.com/avatar.jpg"
                value={photoURL}
                onChange={(e) => {
                  setPhotoURL(e.target.value);
                  setAvatarError(false);
                }}
                className="h-11 rounded-xl border-black/15 bg-white px-4 text-sm text-[#111827] placeholder:text-[#9ca3af] dark:border-white/15 dark:bg-[#111514] dark:text-white"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="password"
              className="text-xs font-medium text-[#374151] dark:text-[#d1d5db]"
            >
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl border-black/15 bg-white px-4 pr-10 text-sm text-[#111827] placeholder:text-[#9ca3af] dark:border-white/15 dark:bg-[#111514] dark:text-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-white"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Password Requirement Indicators */}
            <ul className="mt-2 space-y-1 text-xs text-[#4b5563] dark:text-[#9ca3af]">
              <li className="flex items-center gap-1.5">
                {hasUppercase ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-[#9ca3af]" />
                )}
                At least one uppercase letter (A-Z)
              </li>
              <li className="flex items-center gap-1.5">
                {hasLowercase ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-[#9ca3af]" />
                )}
                At least one lowercase letter (a-z)
              </li>
              <li className="flex items-center gap-1.5">
                {hasMinLength ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-[#9ca3af]" />
                )}
                Minimum 6 characters
              </li>
            </ul>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#18221f] px-6 text-sm font-medium text-white shadow-xs transition hover:bg-[#24332e] disabled:opacity-60 dark:bg-[#ecfdf5] dark:text-[#0f172a] dark:hover:bg-[#d1fae5]"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[#4b5563] dark:text-[#9ca3af]">
          Already have an account?{" "}
          <Link
            href={loginHref}
            className="font-semibold text-[#18221f] underline underline-offset-4 hover:opacity-80 dark:text-[#a7f3d0]"
          >
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-4rem)]" />}>
      <RegisterForm />
    </Suspense>
  );
}