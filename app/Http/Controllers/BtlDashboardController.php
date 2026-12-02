<?php

namespace App\Http\Controllers;

use App\Models\BtlActivity;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BtlDashboardController extends Controller
{
    /**
     * Display the BTL dashboard with map locations and summary metrics.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->hasPermission('promosi.btl.input.read'), 403, 'Anda tidak memiliki akses ke Dashboard BTL.');

        $baseQuery = BtlActivity::query()
            ->when($user->isDealerOnly(), function (Builder $query) use ($user) {
                if ($user->dealer_id) {
                    $query->where('dealer_id', $user->dealer_id);
                } else {
                    $query->whereRaw('1 = 0');
                }
            });

        $mapActivities = (clone $baseQuery)
            ->with(['dealer:id,kode_dealer,nama_dealer', 'creator:id,name'])
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->latest('tanggal_kegiatan')
            ->latest('id')
            ->get();

        $recentActivities = (clone $baseQuery)
            ->with(['dealer:id,kode_dealer,nama_dealer', 'creator:id,name'])
            ->latest('tanggal_kegiatan')
            ->latest('id')
            ->limit(8)
            ->get();

        $stats = [
            'total_kegiatan' => (clone $baseQuery)->count(),
            'total_titik_peta' => $mapActivities->count(),
            'total_leads' => (int) (clone $baseQuery)->sum('db_leads'),
            'total_hot_prospek' => (int) (clone $baseQuery)->sum('hot_prospek'),
            'total_deal' => (int) (clone $baseQuery)->sum('deal'),
        ];

        return Inertia::render('btl/dashboard', [
            'mapActivities' => $mapActivities,
            'recentActivities' => $recentActivities,
            'stats' => $stats,
            'isDealer' => $user->isDealerOnly(),
        ]);
    }
}
