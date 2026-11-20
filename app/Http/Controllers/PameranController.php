<?php

namespace App\Http\Controllers;

use App\Enums\PameranStatus;
use App\Enums\UserRole;
use App\Http\Requests\PameranImportRequest;
use App\Http\Requests\PameranStoreRequest;
use App\Http\Requests\PameranUpdateRequest;
use App\Models\Dealer;
use App\Models\JenisPameran;
use App\Models\Pameran;
use App\Services\PameranExcelService;
use App\Services\WhatsAppService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PameranController extends Controller
{
    /**
     * Display a listing of exhibitions.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $search = $request->string('search')->toString();

        $parseFilter = function (string $key) use ($request): array {
            $raw = $request->input($key);
            if (is_array($raw)) {
                return array_values(array_filter(array_map('strval', $raw), fn ($v) => trim($v) !== ''));
            }
            if (is_string($raw) && trim($raw) !== '') {
                return array_values(array_filter(array_map('trim', explode(',', $raw)), fn ($v) => $v !== ''));
            }

            return [];
        };

        $dealerFilter = $user->isDealerOnly()
            ? ($user->dealer_id ? [(string) $user->dealer_id] : [])
            : $parseFilter('dealer_id');
        $jenisFilter = $parseFilter('jenis_pameran_id');
        $statusFilter = $parseFilter('status');
        $kabupatenFilter = $parseFilter('kabupaten');
        $kecamatanFilter = $parseFilter('kecamatan');

        $pamerans = Pameran::query()
            ->with(['dealer', 'jenisPameran', 'creator', 'spvApprover', 'kabagApprover'])
            ->when($user->isDealerOnly(), function (Builder $query) use ($user) {
                if ($user->dealer_id) {
                    $query->where('dealer_id', $user->dealer_id);
                } else {
                    $query->whereRaw('1 = 0');
                }
            })
            ->when($search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $subQuery) use ($search) {
                    $subQuery->where('kode_pameran_md', 'like', "%{$search}%")
                        ->orWhere('kode_pameran_ahm', 'like', "%{$search}%")
                        ->orWhere('kabupaten', 'like', "%{$search}%")
                        ->orWhere('kecamatan', 'like', "%{$search}%")
                        ->orWhere('detail_alamat', 'like', "%{$search}%")
                        ->orWhereHas('dealer', function (Builder $dealerQuery) use ($search) {
                            $dealerQuery->where('kode_dealer', 'like', "%{$search}%")
                                ->orWhere('nama_dealer', 'like', "%{$search}%");
                        })
                        ->orWhereHas('jenisPameran', function (Builder $jenisQuery) use ($search) {
                            $jenisQuery->where('kode_pameran', 'like', "%{$search}%")
                                ->orWhere('jenis_pameran', 'like', "%{$search}%");
                        });
                });
            })
            ->when(! empty($dealerFilter), function (Builder $query) use ($dealerFilter) {
                $query->whereIn('dealer_id', $dealerFilter);
            })
            ->when(! empty($jenisFilter), function (Builder $query) use ($jenisFilter) {
                $query->whereIn('jenis_pameran_id', $jenisFilter);
            })
            ->when(! empty($statusFilter), function (Builder $query) use ($statusFilter) {
                $query->whereIn('status', $statusFilter);
            })
            ->when(! empty($kabupatenFilter), function (Builder $query) use ($kabupatenFilter) {
                $query->whereIn('kabupaten', $kabupatenFilter);
            })
            ->when(! empty($kecamatanFilter), function (Builder $query) use ($kecamatanFilter) {
                $query->whereIn('kecamatan', $kecamatanFilter);
            })
            ->latest('id')
            ->paginate(10)
            ->withQueryString();

        $dealers = Dealer::query()
            ->select(['id', 'kode_dealer', 'nama_dealer'])
            ->when($user->isDealerOnly(), function (Builder $query) use ($user) {
                if ($user->dealer_id) {
                    $query->where('id', $user->dealer_id);
                } else {
                    $query->whereRaw('1 = 0');
                }
            })
            ->orderBy('nama_dealer')
            ->get();

        $jenisPameranList = JenisPameran::query()
            ->select(['id', 'kode_pameran', 'jenis_pameran', 'icon_map', 'radius_km'])
            ->orderBy('jenis_pameran')
            ->get();

        $kabupatenList = Pameran::query()
            ->whereNotNull('kabupaten')
            ->where('kabupaten', '!=', '')
            ->distinct()
            ->pluck('kabupaten')
            ->sort()
            ->values();

        $kecamatanList = Pameran::query()
            ->whereNotNull('kecamatan')
            ->where('kecamatan', '!=', '')
            ->distinct()
            ->pluck('kecamatan')
            ->sort()
            ->values();

        $today = now()->toDateString();

        $mapPamerans = Pameran::query()
            ->with([
                'dealer:id,kode_dealer,nama_dealer',
                'jenisPameran:id,kode_pameran,jenis_pameran,icon_map,radius_km',
            ])
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->where('tanggal_sewa_berakhir', '>=', $today)
            ->latest('id')
            ->get();

        if ($user->isDealerOnly()) {
            $mapPamerans = $mapPamerans->map(function (Pameran $pameran) use ($user) {
                $pameran->setAttribute('is_other_dealer', $pameran->dealer_id !== $user->dealer_id);

                return $pameran;
            });
        }

        return Inertia::render('pameran/index', [
            'pamerans' => $pamerans,
            'mapPamerans' => $mapPamerans,
            'dealers' => $dealers,
            'jenisPameranList' => $jenisPameranList,
            'kabupatenList' => $kabupatenList,
            'kecamatanList' => $kecamatanList,
            'filters' => [
                'search' => $search,
                'dealer_id' => $dealerFilter,
                'jenis_pameran_id' => $jenisFilter,
                'status' => $statusFilter,
                'kabupaten' => $kabupatenFilter,
                'kecamatan' => $kecamatanFilter,
            ],
        ]);
    }

    /**
     * Show the form for creating a new exhibition.
     */
    public function create(Request $request): Response
    {
        $user = $request->user();

        $dealers = Dealer::query()
            ->select(['id', 'kode_dealer', 'nama_dealer'])
            ->when($user->isDealerOnly(), function (Builder $query) use ($user) {
                if ($user->dealer_id) {
                    $query->where('id', $user->dealer_id);
                } else {
                    $query->whereRaw('1 = 0');
                }
            })
            ->orderBy('nama_dealer')
            ->get();

        $jenisPameranList = JenisPameran::query()
            ->select(['id', 'kode_pameran', 'jenis_pameran', 'icon_map', 'radius_km'])
            ->orderBy('jenis_pameran')
            ->get();

        $existingPamerans = Pameran::query()
            ->with([
                'dealer:id,kode_dealer,nama_dealer',
                'jenisPameran:id,kode_pameran,jenis_pameran,icon_map,radius_km',
            ])
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->latest('id')
            ->get();

        if ($user->isDealerOnly()) {
            $existingPamerans = $existingPamerans->map(function (Pameran $pameran) use ($user) {
                $pameran->setAttribute('is_other_dealer', $pameran->dealer_id !== $user->dealer_id);

                return $pameran;
            });
        }

        return Inertia::render('pameran/create', [
            'dealers' => $dealers,
            'jenisPameranList' => $jenisPameranList,
            'existingPamerans' => $existingPamerans,
        ]);
    }

    /**
     * Store a newly created exhibition in storage.
     */
    public function store(PameranStoreRequest $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->cannot('create', Pameran::class)) {
            abort(403, 'Akun dealer Anda belum terhubung dengan data Dealer.');
        }

        $data = $request->validated();

        if ($user->isDealerOnly()) {
            $data['dealer_id'] = $user->dealer_id;
            $data['kode_pameran_ahm'] = null;
        }

        $data['created_by_user_id'] = $user->id;
        $data['status'] = PameranStatus::MenungguSpv;

        $pameran = Pameran::create($data);

        // Kirim notifikasi WhatsApp pengajuan channel baru ke grup yang sudah ditentukan
        try {
            WhatsAppService::sendChannelCreatedNotification(
                $pameran->fresh(['dealer', 'jenisPameran', 'creator']),
                $user
            );
        } catch (\Throwable $e) {
            Log::error('Failed to trigger WA channel creation notification: '.$e->getMessage());
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Channel berhasil ditambahkan dan menunggu persetujuan SPV.',
        ]);

        return to_route('pameran.index');
    }

    /**
     * Update the specified exhibition in storage.
     */
    public function update(PameranUpdateRequest $request, Pameran $pameran): RedirectResponse
    {
        $user = $request->user();

        if ($user->cannot('update', $pameran)) {
            if ($user->isDealerOnly() && ($pameran->status === PameranStatus::Disetujui || $pameran->spv_approved_at !== null)) {
                abort(403, 'Channel yang sudah disetujui oleh SPV tidak dapat diubah oleh dealer.');
            }

            abort(403, 'Anda tidak memiliki akses untuk mengubah channel dealer lain.');
        }

        $data = $request->validated();

        if ($user->role === UserRole::Dealer) {
            $data['dealer_id'] = $user->dealer_id;
            unset($data['kode_pameran_ahm']);
        }

        $pameran->update($data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Channel berhasil diperbarui.',
        ]);

        return to_route('pameran.index');
    }

    /**
     * Remove the specified exhibition from storage.
     */
    public function destroy(Request $request, Pameran $pameran): RedirectResponse
    {
        $user = $request->user();

        if ($user->cannot('delete', $pameran)) {
            if ($user->isDealerOnly() && ($pameran->status === PameranStatus::Disetujui || $pameran->spv_approved_at !== null)) {
                abort(403, 'Channel yang sudah disetujui tidak dapat dihapus oleh dealer.');
            }

            abort(403, 'Anda tidak memiliki akses untuk menghapus channel dealer lain.');
        }

        Pameran::deleteStoredFile($pameran->file_persetujuan);
        Pameran::deleteStoredFile($pameran->foto_kondisi);

        $pameran->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Channel berhasil dihapus.',
        ]);

        return to_route('pameran.index');
    }

    /**
     * Approve exhibition by SPV.
     */
    public function approveSpv(Request $request, Pameran $pameran): RedirectResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('pcd.channel.approval_spv') && ! $user->hasPermission('pcd.channel_approval_spv') && ! $user->hasAnyRole([UserRole::Spv, UserRole::Superadmin])) {
            abort(403, 'Anda tidak memiliki hak akses untuk menyetujui tahap SPV.');
        }

        if (! in_array($pameran->status, [PameranStatus::MenungguSpv, PameranStatus::MenungguKabag], true)) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Status channel tidak valid untuk disetujui SPV.',
            ]);

            return back();
        }

        $validated = $request->validate([
            'catatan_approval' => ['nullable', 'string', 'max:1000'],
        ]);

        $pameran->approveBySpv($user, $validated['catatan_approval'] ?? null);

        // Kirim notifikasi WhatsApp ke grup yang sudah ditentukan
        try {
            WhatsAppService::sendChannelApprovalNotification(
                $pameran->fresh(['dealer', 'jenisPameran', 'creator', 'spvApprover']),
                $user,
                $validated['catatan_approval'] ?? null
            );
        } catch (\Throwable $e) {
            Log::error('Gagal mengirim notifikasi WA approval SPV: '.$e->getMessage());
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Channel berhasil disetujui oleh SPV. Kode Channel MD ({$pameran->kode_pameran_md}) telah diterbitkan.",
        ]);

        return back();
    }

    /**
     * Approve exhibition by Kabag (deprecated: delegates to SPV approval).
     */
    public function approveKabag(Request $request, Pameran $pameran): RedirectResponse
    {
        return $this->approveSpv($request, $pameran);
    }

    /**
     * Reject exhibition with optional reason.
     */
    public function reject(Request $request, Pameran $pameran): RedirectResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('pcd.channel.approval_spv') && ! $user->hasPermission('pcd.channel_approval_spv') && ! $user->hasAnyRole([UserRole::Spv, UserRole::Superadmin])) {
            abort(403, 'Anda tidak memiliki hak akses untuk menolak channel.');
        }

        if (! in_array($pameran->status, [PameranStatus::MenungguSpv, PameranStatus::MenungguKabag], true)) {
            abort(403, 'SPV hanya dapat menolak channel pada tahap menunggu persetujuan.');
        }

        $validated = $request->validate([
            'catatan_penolakan' => ['nullable', 'string', 'max:1000'],
        ]);

        $pameran->reject($user, $validated['catatan_penolakan'] ?? null);

        // Kirim notifikasi WhatsApp penolakan channel ke grup yang sudah ditentukan
        try {
            WhatsAppService::sendChannelRejectionNotification(
                $pameran->fresh(['dealer', 'jenisPameran', 'creator', 'spvApprover']),
                $user,
                $validated['catatan_penolakan'] ?? null
            );
        } catch (\Throwable $e) {
            Log::error('Failed to trigger WA channel rejection notification: '.$e->getMessage());
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Channel telah ditolak.',
        ]);

        return back();
    }

    /**
     * Export channel data to Excel file.
     */
    public function export(Request $request, PameranExcelService $excelService): StreamedResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('pcd.channel.export') && ! $user->hasRole(UserRole::Superadmin)) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengekspor data channel.');
        }

        return $excelService->export($request->all(), $user);
    }

    /**
     * Download template Excel for importing channel data.
     */
    public function template(Request $request, PameranExcelService $excelService): StreamedResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('pcd.channel.import') && ! $user->hasRole(UserRole::Superadmin)) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengunduh template import channel.');
        }

        return $excelService->template();
    }

    /**
     * Import channel data from uploaded Excel file.
     */
    public function import(PameranImportRequest $request, PameranExcelService $excelService): RedirectResponse
    {
        $user = $request->user();

        if (! $user->hasPermission('pcd.channel.import') && ! $user->hasRole(UserRole::Superadmin)) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengimpor data channel.');
        }

        $result = $excelService->import($request->file('file'), $user);

        if ($result['imported'] > 0) {
            $msg = "Berhasil mengimpor {$result['imported']} data channel.";
            if ($result['skipped'] > 0) {
                $msg .= " ({$result['skipped']} data dilewati).";
            }
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => $msg,
            ]);
        } else {
            $msg = 'Tidak ada data channel yang berhasil diimpor.';
            if (! empty($result['errors'])) {
                $msg .= ' Alasan: '.$result['errors'][0];
            }
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $msg,
            ]);
        }

        return to_route('pameran.index');
    }

    /**
     * Upload approval document file for channel (max 2MB, PDF/PPT/Excel).
     */
    public function uploadPersetujuan(Request $request, Pameran $pameran): RedirectResponse
    {
        $user = $request->user();

        if ($user->cannot('uploadPersetujuan', $pameran)) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengunggah file persetujuan channel ini.');
        }

        $request->validate([
            'file' => ['required', 'file', 'mimes:pdf,ppt,pptx,xls,xlsx', 'max:2048'],
        ], [
            'file.required' => 'File persetujuan wajib diunggah.',
            'file.mimes' => 'Format file persetujuan harus berupa PDF, PPT, PPTX, XLS, atau XLSX.',
            'file.max' => 'Ukuran file persetujuan maksimal 2MB.',
        ]);

        $file = $request->file('file');
        $originalName = $file->getClientOriginalName();

        Pameran::deleteStoredFile($pameran->file_persetujuan);

        $storedPath = $file->store('pameran/persetujuan', 'public');

        $pameran->update([
            'file_persetujuan' => $storedPath,
            'file_persetujuan_nama' => $originalName,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'File persetujuan channel berhasil diunggah.',
        ]);

        return back();
    }

    /**
     * Update condition photo of channel.
     */
    public function updateKondisi(Request $request, Pameran $pameran): RedirectResponse
    {
        $user = $request->user();

        if ($user->cannot('updateKondisi', $pameran)) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengupdate foto kondisi channel ini.');
        }

        $validated = $request->validate([
            'foto' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'catatan_kondisi' => ['nullable', 'string', 'max:1000'],
        ], [
            'foto.required' => 'Foto kondisi channel wajib diunggah.',
            'foto.image' => 'File harus berupa gambar.',
            'foto.mimes' => 'Format foto harus berupa JPG, JPEG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto maksimal 5MB.',
        ]);

        Pameran::deleteStoredFile($pameran->foto_kondisi);

        $storedPath = $request->file('foto')->store('pameran/kondisi', 'public');

        $pameran->update([
            'foto_kondisi' => $storedPath,
            'catatan_kondisi' => $validated['catatan_kondisi'] ?? null,
            'kondisi_updated_at' => now(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Foto kondisi channel berhasil diperbarui.',
        ]);

        return back();
    }
}
