<?php

namespace App\Http\Controllers;

use App\Http\Requests\BtlActivityStoreRequest;
use App\Http\Requests\BtlActivityUpdateRequest;
use App\Models\BtlActivity;
use App\Models\Dealer;
use App\Models\Kabupaten;
use App\Services\PhotoExifService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BtlActivityController extends Controller
{
    /**
     * Display a listing of BTL activities.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->hasPermission('promosi.btl.input.read'), 403, 'Anda tidak memiliki akses ke menu Input BTL.');

        $search = $request->string('search')->toString();
        $dealerId = $request->string('dealer_id')->toString();
        $kabupaten = $request->string('kabupaten')->toString();
        $tanggalDari = $request->string('tanggal_dari')->toString();
        $tanggalSampai = $request->string('tanggal_sampai')->toString();

        $baseQuery = BtlActivity::query()
            ->when($user->isDealerOnly(), function (Builder $query) use ($user) {
                if ($user->dealer_id) {
                    $query->where('dealer_id', $user->dealer_id);
                } else {
                    $query->whereRaw('1 = 0');
                }
            });

        $activities = (clone $baseQuery)
            ->with(['dealer:id,kode_dealer,nama_dealer', 'creator:id,name'])
            ->when($search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $subQuery) use ($search) {
                    $subQuery->where('nama_kegiatan', 'like', "%{$search}%")
                        ->orWhere('lokasi', 'like', "%{$search}%")
                        ->orWhere('kabupaten', 'like', "%{$search}%")
                        ->orWhere('unit_display', 'like', "%{$search}%")
                        ->orWhereHas('dealer', function (Builder $dealerQuery) use ($search) {
                            $dealerQuery->where('nama_dealer', 'like', "%{$search}%")
                                ->orWhere('kode_dealer', 'like', "%{$search}%");
                        });
                });
            })
            ->when(! $user->isDealerOnly() && $dealerId !== '' && $dealerId !== 'all', function (Builder $query) use ($dealerId) {
                $query->where('dealer_id', $dealerId);
            })
            ->when($kabupaten !== '' && $kabupaten !== 'all', fn (Builder $query) => $query->where('kabupaten', $kabupaten))
            ->when($tanggalDari !== '', fn (Builder $query) => $query->whereDate('tanggal_kegiatan', '>=', $tanggalDari))
            ->when($tanggalSampai !== '', fn (Builder $query) => $query->whereDate('tanggal_kegiatan', '<=', $tanggalSampai))
            ->latest('tanggal_kegiatan')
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

        $masterKabupatens = Kabupaten::query()->orderBy('nama_kabupaten')->pluck('nama_kabupaten');
        $btlKabupatens = (clone $baseQuery)
            ->whereNotNull('kabupaten')
            ->where('kabupaten', '!=', '')
            ->distinct()
            ->pluck('kabupaten');
        $kabupatenList = $masterKabupatens->merge($btlKabupatens)->unique()->sort()->values();

        $stats = [
            'total_kegiatan' => (clone $baseQuery)->count(),
            'total_leads' => (int) (clone $baseQuery)->sum('db_leads'),
            'total_hot_prospek' => (int) (clone $baseQuery)->sum('hot_prospek'),
            'total_deal' => (int) (clone $baseQuery)->sum('deal'),
        ];

        return Inertia::render('btl/index', [
            'activities' => $activities,
            'dealers' => $dealers,
            'kabupatenList' => $kabupatenList,
            'stats' => $stats,
            'isDealer' => $user->isDealerOnly(),
            'dealerId' => $user->dealer_id,
            'can' => [
                'write' => $user->hasPermission('promosi.btl.input.write'),
                'delete' => $user->hasPermission('promosi.btl.input.delete'),
            ],
            'filters' => [
                'search' => $search,
                'dealer_id' => $dealerId,
                'kabupaten' => $kabupaten,
                'tanggal_dari' => $tanggalDari,
                'tanggal_sampai' => $tanggalSampai,
            ],
        ]);
    }

    /**
     * Store a newly created BTL activity in storage.
     */
    public function store(BtlActivityStoreRequest $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->safe()->except(['foto']);

        if ($user->isDealerOnly()) {
            abort_if($user->dealer_id === null, 403, 'Akun dealer Anda belum terhubung dengan data Dealer.');
            $data['dealer_id'] = $user->dealer_id;
        }

        $data['foto'] = $request->file('foto')->store('btl', 'public');
        $data['created_by_user_id'] = $user->id;

        BtlActivity::create($data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data kegiatan BTL berhasil disimpan.',
        ]);

        return to_route('btl.index');
    }

    /**
     * Update the specified BTL activity in storage.
     */
    public function update(BtlActivityUpdateRequest $request, BtlActivity $btl): RedirectResponse
    {
        $user = $request->user();

        if ($user->isDealerOnly()) {
            abort_if($user->dealer_id === null || $btl->dealer_id !== $user->dealer_id, 403, 'Anda tidak memiliki akses untuk mengubah data BTL dealer lain.');
        }

        $data = $request->safe()->except(['foto', 'remove_foto']);

        if ($user->isDealerOnly()) {
            $data['dealer_id'] = $user->dealer_id;
        }

        if ($request->hasFile('foto')) {
            BtlActivity::deleteStoredFile($btl->foto);
            $data['foto'] = $request->file('foto')->store('btl', 'public');
        }

        $btl->update($data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data kegiatan BTL berhasil diperbarui.',
        ]);

        return to_route('btl.index');
    }

    /**
     * Remove the specified BTL activity from storage.
     */
    public function destroy(Request $request, BtlActivity $btl): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->hasPermission('promosi.btl.input.delete'), 403, 'Anda tidak memiliki izin menghapus data BTL.');

        if ($user->isDealerOnly()) {
            abort_if($user->dealer_id === null || $btl->dealer_id !== $user->dealer_id, 403, 'Anda tidak memiliki akses untuk menghapus data BTL dealer lain.');
        }

        BtlActivity::deleteStoredFile($btl->foto);
        $btl->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data kegiatan BTL berhasil dihapus.',
        ]);

        return to_route('btl.index');
    }

    /**
     * Extract GPS coordinates from an uploaded photo's EXIF metadata.
     */
    public function extractExif(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $user->hasPermission('promosi.btl.input.write') || $user->hasPermission('promosi.btl.input.read'),
            403,
            'Anda tidak memiliki akses untuk membaca metadata foto BTL.'
        );

        $request->validate([
            'foto' => ['required', 'file', 'image', 'max:5120'],
        ]);

        $gps = PhotoExifService::extractGps($request->file('foto')->getRealPath());

        return response()->json([
            'has_gps' => $gps !== null,
            'latitude' => $gps['latitude'] ?? null,
            'longitude' => $gps['longitude'] ?? null,
        ]);
    }
}
