export const TICKET_SSO_PARAM = "__ticket_sso";

export function validTicketId(id: string) {
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
}

export function getTicketId(pathname: string): string | undefined {
  const id =
    /^\/(?:tickets|requests|tickets\/from-email|tickets-from-mail\/view)\/([1-9]\d*)\/?$/i.exec(
      pathname,
    )?.[1];
  return id && validTicketId(id) ? id : undefined;
}

export function getHomepageTicketUrl({
  pathname,
  search,
  hash,
}: Pick<Location, "pathname" | "search" | "hash">): URL | undefined {
  const id = getTicketId(pathname);
  if (!id) return undefined;
  const url = new URL(`/open-ticket/${id}`, import.meta.env.VITE_HOMEPAGE_URL);
  url.search = search;
  url.hash = hash;
  // When Ticket still has no usable session after SSO, let the user retry.
  const returned = url.searchParams.get(TICKET_SSO_PARAM) === "return";
  url.searchParams.delete(TICKET_SSO_PARAM);
  if (returned) url.searchParams.set(TICKET_SSO_PARAM, "retry");
  return url;
}
