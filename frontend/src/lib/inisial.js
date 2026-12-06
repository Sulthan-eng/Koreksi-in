const POLA_HURUF_ATAU_ANGKA = /[\p{L}\p{N}]/u;

function inisialKata(kata) {
  return Array.from(kata).find((titikKode) =>
    POLA_HURUF_ATAU_ANGKA.test(titikKode),
  );
}

export function inisialDariNama(nama) {
  if (typeof nama !== "string") return "";
  const kata = nama
    .trim()
    .split(/\s+/)
    .filter((kata) => POLA_HURUF_ATAU_ANGKA.test(kata));
  if (kata.length === 0) return "";
  if (kata.length === 1) return inisialKata(kata[0]).toUpperCase();
  return (
    inisialKata(kata[0]) + inisialKata(kata[kata.length - 1])
  ).toUpperCase();
}
