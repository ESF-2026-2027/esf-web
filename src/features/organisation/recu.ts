/** Règles du justificatif, partagées par l'écran et le BFF : PDF, PNG ou JPG, 5 Mo au plus (maquette). */

export const TAILLE_MAX_RECU = 5 * 1024 * 1024;
export const FORMATS_RECU = "application/pdf,image/png,image/jpeg";
export const RECU_TROP_LOURD = "Choisissez un fichier de 5 Mo ou moins.";
export const RECU_FORMAT_REFUSE = "Choisissez un fichier PDF, PNG ou JPG.";

const SIGNATURES: [type: string, octets: number[]][] = [
  ["application/pdf", [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ["image/png", [0x89, 0x50, 0x4e, 0x47]],
  ["image/jpeg", [0xff, 0xd8, 0xff]]
];

/** Contrôle rapide à l'écran, sur ce que le navigateur déclare. Renvoie le message à afficher. */
export function refusRecu({ type, size }: { type: string; size: number }): string | null {
  if (!FORMATS_RECU.split(",").includes(type)) return RECU_FORMAT_REFUSE;
  return size > TAILLE_MAX_RECU ? RECU_TROP_LOURD : null;
}

/** Type réel, lu sur les premiers octets : le nom et le type déclarés peuvent mentir. `null` si refusé. */
export const typeDuContenu = (octets: Uint8Array): string | null =>
  SIGNATURES.find(([, signature]) => signature.every((octet, rang) => octets[rang] === octet))?.[0] ?? null;
