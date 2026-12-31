import { NextRequest, NextResponse } from "next/server";

/**
 * BFF Kernel : le SEUL endroit où la clé API serveur est utilisée.
 *
 * Règles de sécurité (ne pas assouplir sans revue) :
 *  1. Les en-têtes envoyés au Kernel sont construits par ALLOW-LIST. On ne recopie jamais
 *     aveuglément ceux du navigateur : sinon un client peut injecter `X-Api-Key` et se faire
 *     passer pour l'application (élévation de privilèges).
 *  2. `X-Api-Key` / `X-Client-Id` proviennent EXCLUSIVEMENT de l'environnement serveur.
 *  3. Les chemins atteignables sont restreints (`KERNEL_ALLOWED_PATH_PREFIXES`) : sans cela le
 *     navigateur peut viser n'importe quel endpoint Kernel — y compris d'administration — avec
 *     les identifiants du serveur.
 *  4. Sans jeton utilisateur (`Authorization: Bearer …`), la requête s'arrête ici en 401, sauf pour
 *     les chemins de `KERNEL_PUBLIC_PATH_PREFIXES`. Le BFF ne juge que la présence du jeton : c'est
 *     le Kernel qui en vérifie la signature, l'expiration et les droits.
 */

/** En-têtes de la requête navigateur qu'on accepte de relayer au Kernel. */
const FORWARDABLE_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  // Session utilisateur (JWT Kernel) : c'est bien l'utilisateur qui s'authentifie, pas le serveur.
  "authorization",
  // Contexte métier : le Kernel les revalide contre la session signée.
  "x-organization-id",
  "x-agency-id",
  // Paiement : évite qu'un double clic débite deux fois. Le Swagger du Kernel ne documente pas cet
  // en-tête (il a un champ `idempotencyKey` sur la recharge) : prise en compte à confirmer.
  "idempotency-key"
];

/** Périmètre par défaut si la variable d'environnement manque : les onze cores, sans api/admin/. */
const DEFAULT_ALLOWED_PATH_PREFIXES =
  "api/auth/,api/users/me/,api/actors/,api/roles/,api/organizations/,api/files/," +
  "api/product-core/,api/inventory/,api/sales/,api/payments/,api/v1/hrm/,api/v1/education/";

/** Chemins utilisables avant la connexion (liste à confirmer avec Yowyob). */
const DEFAULT_PUBLIC_PATH_PREFIXES =
  "api/auth/login,api/auth/sign-up,api/auth/refresh,api/auth/forgot-password,api/auth/reset-password," +
  "api/auth/captcha,api/auth/discover-contexts,api/auth/discover-sign-up-contexts,api/auth/select-context," +
  "api/auth/email-verification/,api/auth/phone-verification/";

/** En-têtes de réponse à ne jamais renvoyer tels quels au navigateur. */
const STRIPPED_RESPONSE_HEADERS = ["content-encoding", "content-length", "transfer-encoding", "connection"];

function kernelBaseUrl(): string {
  return (process.env.KERNEL_BASE_URL ?? "https://kernel-core.yowyob.com").replace(/\/$/, "");
}

function parsePrefixes(value: string): string[] {
  return value
    .split(",")
    .map(prefix => prefix.trim().replace(/^\/|\/$/g, ""))
    .filter(Boolean);
}

/** Vrai si le chemin est l'un des préfixes, ou se trouve en dessous (segments entiers). */
function matchesPrefix(path: string, prefixes: string[]): boolean {
  return prefixes.some(prefix => path === prefix || path.startsWith(`${prefix}/`));
}

/**
 * Adresse visée au Kernel, ou `null` si le chemin sort du périmètre déclaré. Le contrôle porte sur
 * l'adresse telle que `fetch` l'enverra : `URL` résout `..` et ses formes encodées (`%2e%2e`), qui
 * contourneraient sinon la liste.
 */
function resolveTarget(path: string[], search: string): { url: URL; path: string } | null {
  const suffix = path.join("/");
  if (/\.\.|%2f|%5c|\\/i.test(suffix)) return null;
  const url = new URL(`${kernelBaseUrl()}/${suffix}`);
  url.search = search;
  const effectivePath = url.pathname.slice(new URL(`${kernelBaseUrl()}/`).pathname.length);
  const allowed = parsePrefixes(process.env.KERNEL_ALLOWED_PATH_PREFIXES || DEFAULT_ALLOWED_PATH_PREFIXES);
  return matchesPrefix(effectivePath, allowed) ? { url, path: effectivePath } : null;
}

/** Une session utilisateur est exigée partout, sauf sur les chemins publics. */
function hasRequiredSession(request: NextRequest, path: string): boolean {
  if (/^Bearer\s+\S+$/i.test(request.headers.get("authorization") ?? "")) return true;
  const publicPrefixes = process.env.KERNEL_PUBLIC_PATH_PREFIXES ?? DEFAULT_PUBLIC_PATH_PREFIXES;
  return matchesPrefix(path, parsePrefixes(publicPrefixes));
}

function buildHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  for (const name of FORWARDABLE_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // Identité de l'application : serveur uniquement, jamais influençable par le navigateur.
  const clientId = process.env.KERNEL_CLIENT_ID;
  const apiKey = process.env.KERNEL_API_KEY;
  if (clientId) headers.set("X-Client-Id", clientId);
  if (apiKey) headers.set("X-Api-Key", apiKey);

  // Le tenant peut venir de la session (en-tête client) mais le Kernel le revalide ; à défaut on
  // retombe sur le tenant configuré côté serveur.
  const tenantId = request.headers.get("x-tenant-id") ?? process.env.KERNEL_TENANT_ID;
  if (tenantId) headers.set("X-Tenant-Id", tenantId);

  return headers;
}

export async function proxyKernelRequest(request: NextRequest, path: string[]): Promise<NextResponse> {
  const target = resolveTarget(path, request.nextUrl.search);
  if (!target) {
    return NextResponse.json(
      { success: false, message: "Chemin Kernel non autorisé par le BFF.", errorCode: "PATH_NOT_ALLOWED" },
      { status: 403 }
    );
  }

  if (!hasRequiredSession(request, target.path)) {
    return NextResponse.json(
      { success: false, message: "Connexion requise.", errorCode: "SESSION_REQUIRED" },
      { status: 401 }
    );
  }

  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();

  const response = await fetch(target.url, {
    method: request.method,
    headers: buildHeaders(request),
    body,
    cache: "no-store",
    redirect: "manual"
  });

  const responseHeaders = new Headers(response.headers);
  for (const name of STRIPPED_RESPONSE_HEADERS) responseHeaders.delete(name);

  return new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders
  });
}
