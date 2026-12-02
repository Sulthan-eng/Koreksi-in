export function urutkanDaftarBatch(daftar) {
  const aktif = [];
  const selesai = [];

  for (const batch of daftar) {
    if (batch.status === "selesai") {
      selesai.push(batch);
    } else {
      aktif.push(batch);
    }
  }

  return [...aktif, ...selesai];
}

export function pengumumanBatchDipindahkan(
  namaBatch,
  baruDiselesaikan = false,
) {
  if (!namaBatch) return "";
  if (baruDiselesaikan) {
    return `Batch ${namaBatch} berhasil diselesaikan dan dipindahkan ke bagian bawah daftar.`;
  }
  return `Batch ${namaBatch} dipindahkan ke bagian bawah daftar.`;
}
