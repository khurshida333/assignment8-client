"use client";

import { Suspense,useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, HeartHandshake, Loader2 } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { exchangeSessionForJwt } from "@/lib/api-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);


  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await signIn.email({
        email: email.trim(),
        password,
      });

      if (error) {
        toast.error(error.message || "Invalid email or password.");
        return;
      }

      const userEmail = data?.user?.email || email.trim();
      const userName = data?.user?.name || "Volunteer";
      await exchangeSessionForJwt(userEmail, userName);

      setEmail("");
      setPassword("");
      toast.success("Logged in successfully!");
      router.push(callbackUrl);
      router.refresh();
    } catch {
      toast.error("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      await signIn.social({
        provider: "google",
        callbackURL: callbackUrl,
      });
    } catch {
      toast.error("Google sign-in failed. Please try again.");
      setGoogleLoading(false);
    }
  };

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
        </div>

        <form
          onSubmit={handleEmailLogin}
          autoComplete="off"
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              className="text-xs font-medium text-[#374151] dark:text-[#d1d5db]"
            >
              Email
            </Label>
            <Input
              id="email"
              name="login-email"
              type="email"
              autoComplete="off"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl border-black/15 bg-white px-4 text-sm text-[#111827] placeholder:text-[#9ca3af] dark:border-white/15 dark:bg-[#111514] dark:text-white"
              required
            />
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
                name="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl border-black/15 bg-white px-4 pr-10 text-sm text-[#111827] placeholder:text-[#9ca3af] dark:border-white/15 dark:bg-[#111514] dark:text-white"
                required
              />
            
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-white"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={loading || googleLoading}
              className="inline-flex h-10 min-w-32 items-center justify-center rounded-xl bg-[#18221f] px-6 text-sm font-medium text-white shadow-xs transition hover:bg-[#24332e] disabled:opacity-60 dark:bg-[#ecfdf5] dark:text-[#0f172a] dark:hover:bg-[#d1fae5]"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign In
            </button>
          </div>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280] dark:text-[#9ca3af]">
            or
          </span>
          <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || googleLoading}
          className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-black/15 bg-white px-4 text-sm font-medium text-[#111827] transition hover:bg-[#f3f4f6] disabled:opacity-60 dark:border-white/15 dark:bg-[#111514] dark:text-white dark:hover:bg-[#1f2624]"
        >
          {googleLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <svg
              className="mr-2 h-4 w-4"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
          )}
          Continue with Google
        </button>

        <p className="mt-6 text-center text-xs text-[#4b5563] dark:text-[#9ca3af]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#18221f] underline underline-offset-4 hover:opacity-80 dark:text-[#a7f3d0]"
          >
            Register now
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <section className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#e7ecea] px-4 py-12 dark:bg-[#111514]">
          <div
            className="h-96 w-full max-w-md animate-pulse bg-white/70 dark:bg-white/5"
            style={{
              borderTopLeftRadius: "0.65rem",
              borderTopRightRadius: "5.5rem",
              borderBottomRightRadius: "0.65rem",
              borderBottomLeftRadius: "5.5rem",
            }}
          />
        </section>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
