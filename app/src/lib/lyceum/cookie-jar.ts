export interface LyceumUserDataCookie {
  id: string;
  name?: string;
  login?: string;
  roles?: string;
}

function splitSetCookieFallback(headerValue: string): string[] {
  // Evita quebrar em vírgulas dentro de Expires=Wed, 21 Oct 2026 ...
  return headerValue.split(/,(?=\s*[A-Za-z0-9_.-]+=)/);
}

export class LyceumCookieJar {
  private readonly cookies = new Map<string, string>();

  absorbResponse(response: Response): void {
    const headers = response.headers as Headers & {
      getSetCookie?: () => string[];
    };

    const rawCookies =
      typeof headers.getSetCookie === "function"
        ? headers.getSetCookie()
        : (() => {
            const combined = response.headers.get("set-cookie");
            return combined ? splitSetCookieFallback(combined) : [];
          })();

    for (const entry of rawCookies) {
      const firstPair = entry.split(";")[0]?.trim();
      if (!firstPair) continue;
      const eqIndex = firstPair.indexOf("=");
      if (eqIndex <= 0) continue;
      const name = firstPair.slice(0, eqIndex).trim();
      const value = firstPair.slice(eqIndex + 1).trim();
      if (!name) continue;
      if (!value) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  get(name: string): string | undefined {
    return this.cookies.get(name);
  }

  toCookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  }

  parseUserDataCookie(): LyceumUserDataCookie | null {
    const raw = this.cookies.get("user-data");
    if (!raw) return null;

    try {
      const unquoted = raw.replace(/^"|"$/g, "");
      const urlDecoded = decodeURIComponent(unquoted);
      const jsonText = Buffer.from(urlDecoded, "base64").toString("utf8");
      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      const id = parsed.id != null ? String(parsed.id).trim() : "";
      if (!id) return null;
      return {
        id,
        name: typeof parsed.name === "string" ? parsed.name : undefined,
        login: typeof parsed.login === "string" ? parsed.login : undefined,
        roles: typeof parsed.roles === "string" ? parsed.roles : undefined,
      };
    } catch {
      return null;
    }
  }
}
