import { Head, Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    Bike,
    Calendar,
    ClipboardList,
    Flame,
    Handshake,
    Image as ImageIcon,
    MapPin,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import BtlDashboardMap from '@/components/btl-dashboard-map';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { dashboard } from '@/routes';
import btlRoute from '@/routes/btl';
import type { BtlActivityItem } from '@/types';

interface BtlDashboardProps {
    mapActivities: BtlActivityItem[];
    recentActivities: BtlActivityItem[];
    stats: {
        total_kegiatan: number;
        total_titik_peta: number;
        total_leads: number;
        total_hot_prospek: number;
        total_deal: number;
    };
    isDealer: boolean;
}

function formatDateIndo(dateStr?: string | null): string {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function formatNumber(val: number): string {
    return new Intl.NumberFormat('id-ID').format(val);
}

export default function BtlDashboard({
    mapActivities,
    recentActivities,
    stats,
    isDealer,
}: BtlDashboardProps) {
    const [focusedActivity, setFocusedActivity] = useState<BtlActivityItem | null>(null);
    const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);

    const dealRate =
        stats.total_leads > 0 ? ((stats.total_deal / stats.total_leads) * 100).toFixed(1) : '0.0';

    return (
        <>
            <Head title="Dashboard BTL" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 border-b border-sidebar-border/70 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-sidebar-border">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                Dashboard BTL
                            </h1>
                            <Badge variant="outline" className="font-normal">
                                Promosi BTL
                            </Badge>
                        </div>
                        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                            Pantau persebaran titik lokasi kegiatan Below The Line (BTL), dokumentasi foto lapangan, serta capaian leads hingga deal.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                            <Link href={btlRoute.index.url()}>
                                <ClipboardList className="size-3.5" />
                                Kelola & Input BTL
                                <ArrowUpRight className="size-3 text-neutral-400" />
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Summary KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-sidebar-border/70 shadow-xs dark:border-sidebar-border">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                                Total Kegiatan BTL
                            </CardTitle>
                            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-950/60">
                                <ClipboardList className="size-4 text-blue-700 dark:text-blue-300" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                {formatNumber(stats.total_kegiatan)}
                            </div>
                            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                                {formatNumber(stats.total_titik_peta)} titik memiliki koordinat peta
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-sidebar-border/70 shadow-xs dark:border-sidebar-border">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                                Total DB / Leads
                            </CardTitle>
                            <div className="rounded-lg bg-indigo-100 p-2 dark:bg-indigo-950/60">
                                <Users className="size-4 text-indigo-700 dark:text-indigo-300" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-400">
                                {formatNumber(stats.total_leads)}
                            </div>
                            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                                Database prospek terjaring
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-sidebar-border/70 shadow-xs dark:border-sidebar-border">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                Total Hot Prospek
                            </CardTitle>
                            <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-950/60">
                                <Flame className="size-4 text-amber-700 dark:text-amber-300" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                                {formatNumber(stats.total_hot_prospek)}
                            </div>
                            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                                Prospek potensial siap follow-up
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-sidebar-border/70 shadow-xs dark:border-sidebar-border">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Total Deal
                            </CardTitle>
                            <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-950/60">
                                <Handshake className="size-4 text-emerald-700 dark:text-emerald-300" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                                {formatNumber(stats.total_deal)}
                            </div>
                            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                                Rasio closing {dealRate}% dari DB / Leads
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Map Section */}
                <div className="space-y-3">
                    <div>
                        <h2 className="flex items-center gap-2 text-base font-bold text-neutral-900 dark:text-neutral-100">
                            <MapPin className="size-4 text-rose-500" />
                            Peta Sebaran Lokasi BTL
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            Arahkan kursor pada pinpoint untuk melihat preview foto & rincian kegiatan, atau klik pinpoint untuk membuka detail lengkap.
                        </p>
                    </div>

                    <BtlDashboardMap
                        activities={mapActivities}
                        isDealer={isDealer}
                        focusedActivity={focusedActivity}
                        onClearFocused={() => setFocusedActivity(null)}
                        height="540px"
                    />
                </div>

                {/* Recent BTL Activities */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                                Kegiatan BTL Terbaru
                            </h2>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                Klik titik lokasi untuk menyorot kegiatan pada peta di atas, atau klik foto untuk memperbesar.
                            </p>
                        </div>
                        <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
                            <Link href={btlRoute.index.url()}>
                                Lihat Semua
                                <ArrowUpRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>

                    {recentActivities.length === 0 ? (
                        <Card className="border-sidebar-border/70 p-8 text-center dark:border-sidebar-border">
                            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                                Belum ada kegiatan BTL yang tercatat.
                            </p>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {recentActivities.map((item) => {
                                const hasCoords = item.latitude != null && item.longitude != null;

                                return (
                                    <Card
                                        key={item.id}
                                        className="flex flex-col overflow-hidden border-sidebar-border/70 py-0 shadow-xs transition-shadow hover:shadow-md dark:border-sidebar-border"
                                    >
                                        {item.foto_url ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setLightboxImage({
                                                        url: item.foto_url!,
                                                        title: `${item.nama_kegiatan} (${formatDateIndo(item.tanggal_kegiatan)})`,
                                                    })
                                                }
                                                className="group relative h-36 w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900"
                                                title="Klik untuk memperbesar foto"
                                            >
                                                <img
                                                    src={item.foto_url}
                                                    alt={item.nama_kegiatan}
                                                    className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                                                />
                                            </button>
                                        ) : (
                                            <div className="flex h-36 w-full items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-900">
                                                <ImageIcon className="size-8" />
                                            </div>
                                        )}

                                        <CardContent className="flex flex-1 flex-col justify-between gap-3 p-3.5 text-xs">
                                            <div className="space-y-1.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="font-bold text-neutral-900 dark:text-neutral-100 line-clamp-1">
                                                        {item.nama_kegiatan}
                                                    </h3>
                                                </div>

                                                <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                                                    <Calendar className="size-3 shrink-0" />
                                                    <span>{formatDateIndo(item.tanggal_kegiatan)}</span>
                                                    <span>•</span>
                                                    <span className="truncate font-medium text-neutral-700 dark:text-neutral-300">
                                                        {item.dealer?.nama_dealer || '-'}
                                                    </span>
                                                </div>

                                                <div className="flex items-start gap-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                                                    <MapPin className="size-3 shrink-0 text-rose-500 mt-0.5" />
                                                    <span className="line-clamp-2">
                                                        {item.kabupaten ? `${item.kabupaten} — ` : ''}
                                                        {item.lokasi}
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                                    <Bike className="size-3 shrink-0" />
                                                    <span className="truncate">{item.unit_display}</span>
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                                                    <div className="rounded bg-indigo-50 px-1.5 py-1 dark:bg-indigo-950/40">
                                                        <span className="block text-indigo-600 dark:text-indigo-300">Leads</span>
                                                        <span className="font-bold text-indigo-900 dark:text-indigo-100">
                                                            {formatNumber(item.db_leads)}
                                                        </span>
                                                    </div>
                                                    <div className="rounded bg-amber-50 px-1.5 py-1 dark:bg-amber-950/40">
                                                        <span className="block text-amber-600 dark:text-amber-300">Hot</span>
                                                        <span className="font-bold text-amber-900 dark:text-amber-100">
                                                            {formatNumber(item.hot_prospek)}
                                                        </span>
                                                    </div>
                                                    <div className="rounded bg-emerald-50 px-1.5 py-1 dark:bg-emerald-950/40">
                                                        <span className="block text-emerald-600 dark:text-emerald-300">Deal</span>
                                                        <span className="font-bold text-emerald-900 dark:text-emerald-100">
                                                            {formatNumber(item.deal)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {hasCoords && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setFocusedActivity(item);
                                                            window.scrollTo({ top: 150, behavior: 'smooth' });
                                                        }}
                                                        className="h-7 w-full gap-1.5 text-[11px]"
                                                    >
                                                        <MapPin className="size-3 text-rose-500" />
                                                        Lihat di Peta
                                                    </Button>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox Preview Foto */}
            <Dialog open={Boolean(lightboxImage)} onOpenChange={(open) => !open && setLightboxImage(null)}>
                <DialogContent className="sm:max-w-3xl p-2 overflow-hidden">
                    <DialogHeader className="px-4 pt-3 pb-2">
                        <DialogTitle className="text-sm">{lightboxImage?.title}</DialogTitle>
                    </DialogHeader>
                    {lightboxImage && (
                        <div className="flex items-center justify-center bg-neutral-950 rounded-lg overflow-hidden max-h-[75vh]">
                            <img
                                src={lightboxImage.url}
                                alt={lightboxImage.title}
                                className="max-h-[75vh] w-auto object-contain"
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

BtlDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Channel',
            href: dashboard(),
        },
        {
            title: 'Dashboard BTL',
            href: btlRoute.dashboard(),
        },
    ],
};
