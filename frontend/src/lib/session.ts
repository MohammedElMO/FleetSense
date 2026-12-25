let renewing: Promise<boolean> | undefined;

export async function sessionFetch(request: Request) {
  const retry = request.clone();
  const response = await fetch(request);
  if (response.status !== 401) return response;
  renewing ??= fetch("/api/auth/refresh", {
    method: "POST", headers: { "X-FleetSense": "1" },
  }).then(r => r.ok).finally(() => { renewing = undefined; });
  if (await renewing) return fetch(retry);
  if (location.pathname.startsWith("/lab")) location.assign("/");
  return response;
}

export function api<T>(path: string): Promise<T>;
export function api(path: string, data: unknown): Promise<unknown>;
export async function api(path: string, data?: unknown): Promise<unknown> {
  const request = new Request(new URL("/api/" + path, location.origin), {
    method: data === undefined ? "GET" : "POST",
    headers: { "Content-Type": data instanceof File ? data.type : "application/json", "X-FleetSense": "1" },
    body: data instanceof File ? data : JSON.stringify(data),
  });
  const res = await (path.startsWith("auth/") ? fetch(request) : sessionFetch(request));
  if (!res.ok) {
    if (res.status === 401 && path !== "auth/login") throw new Error("Sign in to continue.");
    throw new Error(({
      400: "Check the form, dates or verification code.",
      401: "Check your email and password.",
      413: "Choose a photo smaller than 5 MB.",
      415: "Choose a valid JPEG or PNG photo up to 20 megapixels.",
      403: "Your account needs verification or agency approval, or lacks permission.",
      404: "Record or verified customer email not found.",
      409: path.startsWith("auth/")?"This email may already be registered.":
        /^manage\/vehicles(?:\/[0-9a-f-]+)?$/.test(path)?"That registration is already in your fleet. Check archived vehicles too.":
        path.endsWith("/pay")?"This booking is already paid or no longer payable. Refresh your reservations.":
        path.endsWith("/COMPLETED")?"Check the mileage, deposit deduction and reason, then refresh the rental.":
        path.endsWith("/ACTIVE")?"Verify payment, pickup dates, deposit and mileage before checkout.":
        path==="reservations"?"The rate or availability changed. Refresh the vehicle list.":
        "The booking or vehicle status changed. Check existing reservations and refresh.",
    } as Record<number,string>)[res.status] ?? "Service unavailable. Please try again.");
  }
  const text = await res.text();
  return text ? JSON.parse(text) : undefined;
}

export type User = { name: string; email: string; role: "ADMIN" | "AGENCY" | "CUSTOMER" };
