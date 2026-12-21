/** Platzhalter für Vertrags-Stubs während des parallelen Baus. Muss am Ende ungenutzt sein. */
export function nichtUmgesetzt(was: string): never {
  throw new Error(`nicht umgesetzt: ${was}`);
}
