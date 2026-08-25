const KEY = "freightbase_onboarding_token";

export function setOnboardingToken(token: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(KEY, token);
}

export function getOnboardingToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(KEY);
}

export function clearOnboardingToken() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(KEY);
}
