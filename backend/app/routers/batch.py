import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, Response, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import pengajar_saat_ini
from app.models.pengguna import Pengguna
from app.schemas.batch import BatchResponse, BuatBatchRequest, UbahNamaBatchRequest
from app.schemas.file_jawaban import FileJawabanResponse
from app.schemas.hasil_koreksi import (
    EditTeksOcrRequest,
    HasilKoreksiEditResponse,
    HasilKoreksiItem,
    HasilKoreksiNilaiResponse,
    UbahNilaiAkhirRequest,
)
from app.schemas.soal import OcrKunciResponse, SoalResponse, TambahSoalRequest
from app.services import batch as batch_service
from app.services import ekspor as ekspor_service
from app.services import file_jawaban as file_jawaban_service
from app.services import hasil_koreksi as hasil_koreksi_service
from app.services import pemrosesan
from app.services import soal as soal_service

router = APIRouter(prefix="/batch")


def _batch_response(batch) -> BatchResponse:
    return BatchResponse(
        id_batch=batch.id_batch,
        nama_batch=batch.nama_batch,
        status=batch.status,
        dibuat_pada=batch.dibuat_pada,
    )


def _soal_response(soal) -> SoalResponse:
    return SoalResponse(
        id_soal=soal.id_soal, no_soal=soal.no_soal, kunci_jawaban=soal.kunci_jawaban
    )


def _file_jawaban_response(file_jawaban) -> FileJawabanResponse:
    return FileJawabanResponse(
        id_file=file_jawaban.id_file,
        nama_peserta_didik=file_jawaban.nama_peserta_didik,
        status_proses=file_jawaban.status_proses,
        pesan_error=file_jawaban.pesan_error,
    )


def _hasil_koreksi_response(baris) -> HasilKoreksiItem:
    return HasilKoreksiItem(
        id_koreksi=baris.id_koreksi,
        id_file=baris.id_file,
        nama_peserta_didik=baris.nama_peserta_didik,
        no_soal=baris.no_soal,
        teks_ocr=baris.teks_ocr,
        skor_sistem=baris.skor_sistem,
        kategori=baris.kategori,
        skor_revisi=baris.skor_revisi,
        skor_hitung_ulang=baris.skor_hitung_ulang,
    )


def _hasil_koreksi_edit_response(baris) -> HasilKoreksiEditResponse:
    return HasilKoreksiEditResponse(
        id_koreksi=baris.id_koreksi,
        teks_ocr=baris.teks_ocr,
        skor_sistem=baris.skor_sistem,
        kategori=baris.kategori,
        skor_hitung_ulang=baris.skor_hitung_ulang,
    )


@router.get("", response_model=list[BatchResponse])
async def daftar_batch(
    pengguna: Pengguna = Depends(pengajar_saat_ini), db: AsyncSession = Depends(get_db)
) -> list[BatchResponse]:
    batch_list = await batch_service.daftar_batch(db, pengguna)
    return [_batch_response(batch) for batch in batch_list]


@router.post("", response_model=BatchResponse, status_code=201)
async def buat_batch(
    body: BuatBatchRequest,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> BatchResponse:
    batch = await batch_service.buat_batch(db, pengguna, body.nama_batch)
    return _batch_response(batch)


@router.get("/{id_batch}", response_model=BatchResponse)
async def ambil_batch(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> BatchResponse:
    batch = await batch_service.ambil_batch(db, pengguna, id_batch)
    return _batch_response(batch)


@router.patch("/{id_batch}", response_model=BatchResponse)
async def ubah_nama_batch(
    id_batch: uuid.UUID,
    body: UbahNamaBatchRequest,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> BatchResponse:
    batch = await batch_service.ubah_nama_batch(db, pengguna, id_batch, body.nama_batch)
    return _batch_response(batch)


@router.delete("/{id_batch}", status_code=204)
async def hapus_batch(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> None:
    await batch_service.hapus_batch(db, pengguna, id_batch)


@router.post("/{id_batch}/selesaikan", response_model=BatchResponse)
async def selesaikan_batch(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> BatchResponse:
    batch = await batch_service.selesaikan_batch(db, pengguna, id_batch)
    return _batch_response(batch)


@router.get("/{id_batch}/soal", response_model=list[SoalResponse])
async def daftar_soal(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> list[SoalResponse]:
    soal_list = await soal_service.daftar_soal(db, pengguna, id_batch)
    return [_soal_response(soal) for soal in soal_list]


@router.post("/{id_batch}/soal", response_model=SoalResponse, status_code=201)
async def tambah_soal(
    id_batch: uuid.UUID,
    body: TambahSoalRequest,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> SoalResponse:
    soal = await soal_service.tambah_soal(db, pengguna, id_batch, body.kunci_jawaban)
    return _soal_response(soal)


@router.post("/{id_batch}/soal/ocr-kunci", response_model=OcrKunciResponse)
async def ocr_kunci_soal(
    id_batch: uuid.UUID,
    file: UploadFile | None = File(default=None),
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> OcrKunciResponse:
    teks = await soal_service.ocr_kunci(db, pengguna, id_batch, file)
    return OcrKunciResponse(teks=teks)


@router.get("/{id_batch}/file-jawaban", response_model=list[FileJawabanResponse])
async def daftar_file_jawaban(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> list[FileJawabanResponse]:
    file_jawaban_list = await file_jawaban_service.daftar_file_jawaban(db, pengguna, id_batch)
    return [_file_jawaban_response(fj) for fj in file_jawaban_list]


@router.post("/{id_batch}/file-jawaban", response_model=list[FileJawabanResponse], status_code=201)
async def unggah_jawaban(
    id_batch: uuid.UUID,
    background_tasks: BackgroundTasks,
    files: list[UploadFile] = File(default=[]),
    nama_peserta_didik: list[str] = Form(default=[]),
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> list[FileJawabanResponse]:
    file_jawaban_list = await file_jawaban_service.unggah_jawaban(
        db, pengguna, id_batch, files, nama_peserta_didik
    )
    background_tasks.add_task(
        pemrosesan.proses_file_jawaban, [fj.id_file for fj in file_jawaban_list]
    )
    return [_file_jawaban_response(fj) for fj in file_jawaban_list]


@router.post("/{id_batch}/file-jawaban/{id_file}/coba-lagi", response_model=FileJawabanResponse)
async def coba_lagi_jawaban(
    id_batch: uuid.UUID,
    id_file: uuid.UUID,
    background_tasks: BackgroundTasks,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> FileJawabanResponse:
    file_jawaban = await file_jawaban_service.coba_lagi_file_jawaban(
        db, pengguna, id_batch, id_file
    )
    background_tasks.add_task(pemrosesan.proses_file_jawaban, [file_jawaban.id_file])
    return _file_jawaban_response(file_jawaban)


@router.get("/{id_batch}/hasil", response_model=list[HasilKoreksiItem])
async def daftar_hasil_koreksi(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> list[HasilKoreksiItem]:
    baris_list = await hasil_koreksi_service.daftar_hasil_koreksi(db, pengguna, id_batch)
    return [_hasil_koreksi_response(baris) for baris in baris_list]


@router.patch("/{id_batch}/hasil/{id_koreksi}", response_model=HasilKoreksiEditResponse)
async def edit_hasil_koreksi(
    id_batch: uuid.UUID,
    id_koreksi: uuid.UUID,
    body: EditTeksOcrRequest,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> HasilKoreksiEditResponse:
    baris = await hasil_koreksi_service.edit_teks_ocr(
        db, pengguna, id_batch, id_koreksi, body.teks_ocr
    )
    return _hasil_koreksi_edit_response(baris)


@router.patch(
    "/{id_batch}/hasil/{id_koreksi}/nilai-akhir", response_model=HasilKoreksiNilaiResponse
)
async def ubah_nilai_akhir_hasil_koreksi(
    id_batch: uuid.UUID,
    id_koreksi: uuid.UUID,
    body: UbahNilaiAkhirRequest,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> HasilKoreksiNilaiResponse:
    baris = await hasil_koreksi_service.ubah_nilai_akhir(
        db, pengguna, id_batch, id_koreksi, body.skor_revisi
    )
    return HasilKoreksiNilaiResponse(id_koreksi=baris.id_koreksi, skor_revisi=baris.skor_revisi)


@router.get("/{id_batch}/ekspor")
async def ekspor_rekap_nilai(
    id_batch: uuid.UUID,
    pengguna: Pengguna = Depends(pengajar_saat_ini),
    db: AsyncSession = Depends(get_db),
) -> Response:
    konten, nama_file = await ekspor_service.ekspor_rekap_nilai(db, pengguna, id_batch)
    return Response(
        content=konten,
        media_type=ekspor_service.MEDIA_TYPE_XLSX,
        headers={
            "Content-Disposition": f'attachment; filename="{nama_file}"',
            "Cache-Control": "no-store",
        },
    )
