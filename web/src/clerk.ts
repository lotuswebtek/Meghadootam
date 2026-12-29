import { Clerk } from "@clerk/clerk-js";
import { ui } from "@clerk/ui";

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;

export const clerk = publishableKey ? new Clerk(publishableKey) : null;
let loaded = false;
let appNavigate: ((to: string, replace: boolean) => void) | null = null;

export function clerkConfigured() {
  return Boolean(clerk);
}

export function clerkIsReady() {
  return loaded;
}

export function setClerkAppNavigate(navigate: (to: string, replace: boolean) => void) {
  appNavigate = navigate;
}

function isAuthPath(pathname: string) {
  return (
    pathname === "/sign-in" ||
    pathname.startsWith("/sign-in/") ||
    pathname === "/sign-up" ||
    pathname.startsWith("/sign-up/")
  );
}

function authKind(pathname: string) {
  if (pathname === "/sign-up" || pathname.startsWith("/sign-up/")) return "signup";
  if (pathname === "/sign-in" || pathname.startsWith("/sign-in/")) return "signin";
  return null;
}

function isClerkHost(hostname: string) {
  return hostname.includes("accounts.dev") || hostname.includes("clerk.");
}

function isClerkInternalPath(value: string) {
  return value.includes("CLERK-ROUTER");
}

function clerkNavigate(to: string, replace: boolean) {
  if (isClerkInternalPath(to)) return;

  const url = new URL(to, window.location.origin);
  if (isClerkInternalPath(url.pathname)) return;

  const currentAuth = isAuthPath(window.location.pathname);
  const targetAuth = isAuthPath(url.pathname) || /\/sign-in|\/sign-up/.test(url.pathname);

  if (url.origin !== window.location.origin) {
    if (isClerkHost(url.hostname) && targetAuth && !currentAuth) {
      return;
    }
    if (replace) window.location.replace(url.href);
    else window.location.assign(url.href);
    return;
  }

  if (targetAuth && !currentAuth) {
    return;
  }

  const next = `${url.pathname}${url.search}${url.hash}`;
  const sameAuthPage =
    authKind(window.location.pathname) !== null &&
    authKind(window.location.pathname) === authKind(url.pathname);

  if (sameAuthPage) {
    if (replace) history.replaceState({}, "", next);
    else history.pushState({}, "", next);
    return;
  }

  if (appNavigate) {
    appNavigate(next, replace);
    return;
  }
  if (replace) history.replaceState({}, "", next);
  else history.pushState({}, "", next);
}

export async function loadClerk() {
  if (!clerk || loaded) return clerk;
  const origin = window.location.origin;
  await clerk.load({
    ui,
    signInUrl: `${origin}/sign-in`,
    signUpUrl: `${origin}/sign-up`,
    signInFallbackRedirectUrl: `${origin}/`,
    signUpFallbackRedirectUrl: `${origin}/`,
    routerPush: (to) => clerkNavigate(to, false),
    routerReplace: (to) => clerkNavigate(to, true),
  });
  loaded = true;
  return clerk;
}

export async function clerkToken() {
  const client = await loadClerk();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const token = await client?.session?.getToken();
    if (token) return token;
    if (!client?.user) return null;
    await new Promise((resolve) => window.setTimeout(resolve, 250));
  }
  return client?.session?.getToken() ?? null;
}
