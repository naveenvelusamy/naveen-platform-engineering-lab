// Only our configured app origin may initiate authenticated mutations.
export function sameOrigin(request: Request, siteOrigin: string): boolean {
  return request.headers.get("origin") === siteOrigin;
}

// Bind writes to the account that rendered the tab; never use this as the owner ID.
export function matchesRenderedAccount(request: Request, authenticatedUserId: string): boolean {
  return request.headers.get("x-learning-account") === authenticatedUserId;
}
