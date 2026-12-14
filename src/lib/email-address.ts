const LOCAL_PART_PATTERN = /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_PATTERN = /^[A-Za-z0-9-]+$/;
const TLD_PATTERN = /^[A-Za-z]{2,}$/;
const PUNYCODE_TLD_PATTERN = /^xn--[A-Za-z0-9-]+$/i;

function isValidLocalPart(local: string): boolean {
  if (local.length < 1 || local.length > 64) return false;
  if (!LOCAL_PART_PATTERN.test(local)) return false;
  if (local.startsWith(".") || local.endsWith(".")) return false;
  if (local.includes("..")) return false;
  return true;
}

function isValidDomain(domain: string): boolean {
  if (domain.length < 1 || domain.length > 253) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  for (const label of labels) {
    if (label.length < 1 || label.length > 63) return false;
    if (!DOMAIN_LABEL_PATTERN.test(label)) return false;
    if (label.startsWith("-") || label.endsWith("-")) return false;
  }
  const tld = labels[labels.length - 1];
  return TLD_PATTERN.test(tld) || PUNYCODE_TLD_PATTERN.test(tld);
}

export function splitEmailAddress(email: string): { local: string; domain: string } | null {
  const value = email.trim();
  const at = value.indexOf("@");
  if (at === -1 || at !== value.lastIndexOf("@")) return null;
  return { local: value.slice(0, at), domain: value.slice(at + 1) };
}

/** Returns a plain-language problem message, or null when the syntax is fine. */
export function checkEmailSyntax(email: string): string | null {
  const value = email.trim();
  if (!value) return "Enter your email address.";
  if (value.length > 254) return "That email address is too long.";
  const parts = splitEmailAddress(value);
  if (!parts || !isValidLocalPart(parts.local) || !isValidDomain(parts.domain)) {
    return "Enter a valid email address like name@example.com.";
  }
  return null;
}

const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.co.za",
  "10minutemail.com",
  "10minutemail.net",
  "10minutemail.org",
  "15minutemail.com",
  "cool.fr.nf",
  "discard.email",
  "discardmail.com",
  "discardmail.de",
  "disposablemail.top",
  "fakemailgenerator.com",
  "getnada.com",
  "grr.la",
  "guerrillamail.biz",
  "guerrillamail.com",
  "guerrillamail.de",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "maildrop.cc",
  "mailexpire.com",
  "mailforspam.com",
  "mailinator.com",
  "mailinator.net",
  "mailinator2.com",
  "mailnesia.com",
  "mailtothis.com",
  "mintemail.com",
  "pokemail.net",
  "sharklasers.com",
  "spam4.me",
  "spamhereplease.com",
  "temp-mail.io",
  "temp-mail.org",
  "tempail.com",
  "tempemail.com",
  "tempinbox.com",
  "tempmail.com",
  "tempmail.net",
  "temporarilyemail.com",
  "throwaway.email",
  "trashmail.com",
  "trashmail.de",
  "trashmail.me",
  "trashmail.net",
  "trashmail.org",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
]);

export function isDisposableEmailDomain(domain: string): boolean {
  const labels = domain.toLowerCase().split(".");
  for (let i = 0; i < labels.length - 1; i += 1) {
    if (DISPOSABLE_DOMAINS.has(labels.slice(i).join("."))) return true;
  }
  return DISPOSABLE_DOMAINS.has(domain.toLowerCase());
}

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmai.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gnail.com": "gmail.com",
  "googlemail.co": "gmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "iclud.com": "icloud.com",
  "icloud.co": "icloud.com",
  "outllook.com": "outlook.com",
  "outlok.com": "outlook.com",
  "protonmal.com": "protonmail.com",
  "yahoo.co": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
};

export function suggestCorrectedDomain(domain: string): string | null {
  return COMMON_DOMAIN_TYPOS[domain.toLowerCase()] ?? null;
}

/** Full sign-up check: syntax, common typos, and disposable domains. */
export function getSignUpEmailProblem(email: string): string | null {
  const syntaxProblem = checkEmailSyntax(email);
  if (syntaxProblem) return syntaxProblem;
  const parts = splitEmailAddress(email);
  if (!parts) return "Enter a valid email address like name@example.com.";
  const domain = parts.domain.toLowerCase();
  const correction = suggestCorrectedDomain(domain);
  if (correction) return `Did you mean ${parts.local}@${correction}?`;
  if (isDisposableEmailDomain(domain)) {
    return "Temporary email addresses can't be used. Please use an email address you control.";
  }
  return null;
}
