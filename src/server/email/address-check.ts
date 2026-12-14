import { promises as dns } from "node:dns";

const DNS_TIMEOUT_MS = 3000;

type DnsLookupResult<T> = { status: "ok"; records: T } | { status: "missing" } | { status: "uncertain" };

async function lookupWithTimeout<T>(run: () => Promise<T>): Promise<DnsLookupResult<T>> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), DNS_TIMEOUT_MS);
  });
  try {
    const result = await Promise.race([run(), timeout]);
    if (result === "timeout") return { status: "uncertain" };
    return { status: "ok", records: result };
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOTFOUND" || code === "ENODATA" || code === "ENODOMAIN") {
      return { status: "missing" };
    }
    return { status: "uncertain" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Checks whether a domain can receive email: it must have MX records, or
 * (for domains using implicit MX) A/AAAA records. Returns true when DNS is
 * slow or erroring so a DNS hiccup never blocks a legitimate sign-up; false
 * only when the domain definitively has no mail path.
 */
export async function hasReceivableDomain(domain: string): Promise<boolean> {
  const exchange = await lookupWithTimeout(() => dns.resolveMx(domain));
  if (exchange.status === "ok") return exchange.records.length > 0;
  if (exchange.status === "uncertain") return true;

  const [ipv4, ipv6] = await Promise.all([
    lookupWithTimeout(() => dns.resolve4(domain)),
    lookupWithTimeout(() => dns.resolve6(domain)),
  ]);
  if (ipv4.status === "uncertain" || ipv6.status === "uncertain") return true;
  const hasAddress =
    (ipv4.status === "ok" && ipv4.records.length > 0) || (ipv6.status === "ok" && ipv6.records.length > 0);
  return hasAddress;
}
