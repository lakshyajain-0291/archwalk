import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

/** The spec text travels in the URL hash, compressed, so a link reproduces the editor exactly. */
export const encodeSpec = (text: string) => compressToEncodedURIComponent(text);

export function decodeSpec(param: string | null): string | null {
  if (!param) return null;
  try {
    return decompressFromEncodedURIComponent(param) || null;
  } catch {
    return null;
  }
}
