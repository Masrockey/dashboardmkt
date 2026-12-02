import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import {
    Bike,
    Building2,
    Calendar,
    Compass,
    ExternalLink,
    Flame,
    Handshake,
    Image as ImageIcon,
    MapPin,
    Maximize2,
    Search,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { MultiSelectFilter } from '@/components/ui/multi-select-filter';
import type { BtlActivityItem } from '@/types';

// Fix default marker icon path issue in Vite bundler
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
});

// Default center: Mataram, Nusa Tenggara Barat
const DEFAULT_CENTER: [number, number] = [-8.5833, 116.1167];
const DEFAULT_ZOOM = 11;

interface BtlDashboardMapProps {
    activities: BtlActivityItem[];
    isDealer?: boolean;
    focusedActivity?: BtlActivityItem | null;
    onClearFocused?: () => void;
    height?: string;
    className?: string;
}

function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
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

function createBtlPinIcon(activity: BtlActivityItem, isSelected: boolean): L.DivIcon {
    const ringColor = isSelected ? '#2563eb' : '#e11d48';
    const ringGlow = isSelected
        ? '0 0 0 4px rgba(37, 99, 235, 0.28), 0 6px 14px rgba(0, 0, 0, 0.28)'
        : '0 4px 10px rgba(0, 0, 0, 0.25)';

    const innerHtml = activity.foto_url
        ? `<img src="${escapeHtml(activity.foto_url)}" alt="${escapeHtml(activity.nama_kegiatan)}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 9999px; display: block;" />`
        : `<div style="width: 100%; height: 100%; border-radius: 9999px; background: ${ringColor}; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 11px;">BTL</div>`;

    return L.divIcon({
        className: 'custom-btl-pin',
        iconSize: [42, 48],
        iconAnchor: [21, 46],
        popupAnchor: [0, -44],
        html: `
            <div style="position: relative; width: 42px; height: 48px; display: flex; flex-direction: column; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 9999px; border: 3px solid ${ringColor}; background: #ffffff; padding: 2px; box-shadow: ${ringGlow}; overflow: hidden;">
                    ${innerHtml}
                </div>
                <div style="width: 0; height: 0; border-left: 7px solid transparent; border-right: 7px solid transparent; border-top: 9px solid ${ringColor}; margin-top: -2px;"></div>
            </div>
        `,
    });
}

export default function BtlDashboardMap({
    activities,
    isDealer = false,
    focusedActivity = null,
    onClearFocused,
    height = '540px',
    className = '',
}: BtlDashboardMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const markersLayerRef = useRef<L.LayerGroup | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDealerFilter, setSelectedDealerFilter] = useState<string[]>([]);
    const [selectedKabupatenFilter, setSelectedKabupatenFilter] = useState<string[]>([]);
    const [tanggalDari, setTanggalDari] = useState('');
    const [tanggalSampai, setTanggalSampai] = useState('');

    const [selectedActivity, setSelectedActivity] = useState<BtlActivityItem | null>(null);
    const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);

    const dealerOptions = useMemo(() => {
        const map = new Map<number, string>();
        activities.forEach((a) => {
            if (a.dealer?.id) {
                const label = a.dealer.kode_dealer
                    ? `${a.dealer.nama_dealer} (${a.dealer.kode_dealer})`
                    : a.dealer.nama_dealer;
                map.set(a.dealer.id, label);
            }
        });
        return Array.from(map.entries())
            .map(([id, label]) => ({ value: String(id), label }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [activities]);

    const kabupatenOptions = useMemo(() => {
        const set = new Set<string>();
        activities.forEach((a) => {
            if (a.kabupaten?.trim()) {
                set.add(a.kabupaten.trim());
            }
        });
        return Array.from(set)
            .sort((a, b) => a.localeCompare(b))
            .map((name) => ({ value: name, label: name }));
    }, [activities]);

    const filteredActivities = useMemo(() => {
        return activities.filter((item) => {
            if (item.latitude == null || item.longitude == null) {
                return false;
            }

            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                const matchNama = item.nama_kegiatan?.toLowerCase().includes(q);
                const matchDealer =
                    item.dealer?.nama_dealer?.toLowerCase().includes(q) ||
                    item.dealer?.kode_dealer?.toLowerCase().includes(q);
                const matchLokasi = item.lokasi?.toLowerCase().includes(q);
                const matchKabupaten = item.kabupaten?.toLowerCase().includes(q);
                const matchUnit = item.unit_display?.toLowerCase().includes(q);

                if (!matchNama && !matchDealer && !matchLokasi && !matchKabupaten && !matchUnit) {
                    return false;
                }
            }

            if (!isDealer && selectedDealerFilter.length > 0) {
                if (!item.dealer_id || !selectedDealerFilter.includes(String(item.dealer_id))) {
                    return false;
                }
            }

            if (selectedKabupatenFilter.length > 0) {
                if (!item.kabupaten || !selectedKabupatenFilter.includes(item.kabupaten.trim())) {
                    return false;
                }
            }

            const dateStr = item.tanggal_kegiatan ? item.tanggal_kegiatan.split('T')[0] : '';
            if (tanggalDari && dateStr < tanggalDari) {
                return false;
            }
            if (tanggalSampai && dateStr > tanggalSampai) {
                return false;
            }

            return true;
        });
    }, [
        activities,
        searchQuery,
        isDealer,
        selectedDealerFilter,
        selectedKabupatenFilter,
        tanggalDari,
        tanggalSampai,
    ]);

    const isFiltered =
        searchQuery.trim() !== '' ||
        (!isDealer && selectedDealerFilter.length > 0) ||
        selectedKabupatenFilter.length > 0 ||
        tanggalDari !== '' ||
        tanggalSampai !== '';

    const handleResetFilters = () => {
        setSearchQuery('');
        setSelectedDealerFilter([]);
        setSelectedKabupatenFilter([]);
        setTanggalDari('');
        setTanggalSampai('');
    };

    const handleCenterMap = () => {
        const map = mapInstanceRef.current;
        if (!map) return;

        const validPoints = filteredActivities
            .map((item) => [Number(item.latitude), Number(item.longitude)] as [number, number])
            .filter(([lat, lng]) => !Number.isNaN(lat) && !Number.isNaN(lng));

        if (validPoints.length === 1) {
            map.flyTo(validPoints[0], 15, { duration: 0.5 });
        } else if (validPoints.length > 1) {
            map.fitBounds(L.latLngBounds(validPoints), { padding: [50, 50], maxZoom: 14 });
        } else {
            map.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.5 });
        }
    };

    // Initialize Leaflet Map
    useEffect(() => {
        if (!mapContainerRef.current || mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: DEFAULT_CENTER,
            zoom: DEFAULT_ZOOM,
            attributionControl: false,
            zoomControl: false,
        });

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
        }).addTo(map);

        const markersLayer = L.layerGroup().addTo(map);
        markersLayerRef.current = markersLayer;
        mapInstanceRef.current = map;

        const resizeObserver = new ResizeObserver(() => {
            map.invalidateSize();
        });
        resizeObserver.observe(mapContainerRef.current);

        return () => {
            resizeObserver.disconnect();
            map.remove();
            mapInstanceRef.current = null;
            markersLayerRef.current = null;
        };
    }, []);

    // Render BTL markers with hover photo/detail tooltip & click handler
    useEffect(() => {
        const map = mapInstanceRef.current;
        const markersLayer = markersLayerRef.current;
        if (!map || !markersLayer) return;

        markersLayer.clearLayers();
        const bounds: [number, number][] = [];

        filteredActivities.forEach((activity) => {
            const lat = Number(activity.latitude);
            const lng = Number(activity.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            bounds.push([lat, lng]);

            const isSelected = selectedActivity?.id === activity.id;
            const icon = createBtlPinIcon(activity, isSelected);
            const marker = L.marker([lat, lng], { icon });

            const photoHtml = activity.foto_url
                ? `
                    <div style="width: 100%; height: 120px; border-radius: 6px; overflow: hidden; margin-bottom: 8px; background: #f3f4f6;">
                        <img
                            src="${escapeHtml(activity.foto_url)}"
                            alt="${escapeHtml(activity.nama_kegiatan)}"
                            style="width: 100%; height: 100%; object-fit: cover; display: block;"
                        />
                    </div>
                `
                : '';

            const dealerLine = activity.dealer?.kode_dealer
                ? `${escapeHtml(activity.dealer.nama_dealer)} (${escapeHtml(activity.dealer.kode_dealer)})`
                : escapeHtml(activity.dealer?.nama_dealer || 'Dealer');

            const tooltipContent = `
                <div style="font-family: inherit; font-size: 12px; line-height: 1.4; width: 255px; padding: 2px;">
                    ${photoHtml}
                    <div style="font-size: 13px; font-weight: 700; color: #111827; margin-bottom: 2px;">
                        ${escapeHtml(activity.nama_kegiatan)}
                    </div>
                    <div style="font-size: 11px; color: #4b5563; margin-bottom: 6px;">
                        <span style="font-weight: 600; color: #1f2937;">${dealerLine}</span>
                    </div>
                    <div style="border-top: 1px dashed #e5e7eb; padding-top: 6px; display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #374151;">
                        <div>&#128197; ${escapeHtml(formatDateIndo(activity.tanggal_kegiatan))}</div>
                        <div>&#128205; ${escapeHtml(activity.kabupaten ? `${activity.kabupaten} — ` : '')}${escapeHtml(activity.lokasi)}</div>
                        <div>&#127949; ${escapeHtml(activity.unit_display)}</div>
                    </div>
                    <div style="margin-top: 8px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; text-align: center;">
                        <div style="background: #eef2ff; border-radius: 4px; padding: 3px 4px;">
                            <div style="font-size: 9px; color: #4338ca; font-weight: 600;">LEADS</div>
                            <div style="font-size: 12px; font-weight: 700; color: #312e81;">${formatNumber(activity.db_leads)}</div>
                        </div>
                        <div style="background: #fffbeb; border-radius: 4px; padding: 3px 4px;">
                            <div style="font-size: 9px; color: #b45309; font-weight: 600;">HOT</div>
                            <div style="font-size: 12px; font-weight: 700; color: #78350f;">${formatNumber(activity.hot_prospek)}</div>
                        </div>
                        <div style="background: #ecfdf5; border-radius: 4px; padding: 3px 4px;">
                            <div style="font-size: 9px; color: #047857; font-weight: 600;">DEAL</div>
                            <div style="font-size: 12px; font-weight: 700; color: #064e3b;">${formatNumber(activity.deal)}</div>
                        </div>
                    </div>
                    <div style="margin-top: 6px; font-size: 10px; color: #6b7280; text-align: center;">
                        Klik pinpoint untuk lihat detail & perbesar foto
                    </div>
                </div>
            `;

            marker.bindTooltip(tooltipContent, {
                direction: 'top',
                offset: [0, -42],
                opacity: 0.98,
                className: 'custom-dashboard-map-tooltip',
            });

            marker.on('click', () => {
                setSelectedActivity(activity);
                map.panTo([lat, lng], { animate: true, duration: 0.45 });
            });

            markersLayer.addLayer(marker);
        });

        // Fit bounds only on initial/filter changes when not triggered by pin selection
        if (bounds.length > 0 && !selectedActivity) {
            if (bounds.length === 1) {
                map.setView(bounds[0], 14);
            } else {
                map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50], maxZoom: 14 });
            }
        }
    }, [filteredActivities, selectedActivity]);

    // Handle external focus selection (e.g. clicking a recent activity card)
    useEffect(() => {
        if (!focusedActivity || focusedActivity.latitude == null || focusedActivity.longitude == null) {
            return;
        }
        const lat = Number(focusedActivity.latitude);
        const lng = Number(focusedActivity.longitude);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return;

        setSelectedActivity(focusedActivity);
        mapInstanceRef.current?.flyTo([lat, lng], 15, { duration: 0.5 });
        onClearFocused?.();
    }, [focusedActivity, onClearFocused]);

    return (
        <>
            <Card className={`relative flex flex-col overflow-hidden border-sidebar-border/70 shadow-xs dark:border-sidebar-border ${className}`}>
                {/* Filter Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-sidebar-border/70 bg-card/60 p-3.5 backdrop-blur-xs dark:border-sidebar-border">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative w-48 sm:w-60">
                            <Search className="absolute left-2.5 top-2.5 size-3.5 text-neutral-400" />
                            <Input
                                placeholder="Cari kegiatan, alamat, unit..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSelectedActivity(null);
                                    setSearchQuery(e.target.value);
                                }}
                                className="h-8 pl-8 text-xs"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-600"
                                >
                                    <X className="size-3" />
                                </button>
                            )}
                        </div>

                        {!isDealer && dealerOptions.length > 0 && (
                            <MultiSelectFilter
                                label="Dealer"
                                placeholder="Semua Dealer"
                                options={dealerOptions}
                                selectedValues={selectedDealerFilter}
                                onChange={(vals) => {
                                    setSelectedActivity(null);
                                    setSelectedDealerFilter(vals);
                                }}
                                className="h-8 w-[150px] sm:w-[170px] text-xs"
                                showSearch={dealerOptions.length > 5}
                            />
                        )}

                        {kabupatenOptions.length > 0 && (
                            <MultiSelectFilter
                                label="Kabupaten"
                                placeholder="Semua Kab/Kota"
                                options={kabupatenOptions}
                                selectedValues={selectedKabupatenFilter}
                                onChange={(vals) => {
                                    setSelectedActivity(null);
                                    setSelectedKabupatenFilter(vals);
                                }}
                                className="h-8 w-[150px] sm:w-[170px] text-xs"
                                showSearch={kabupatenOptions.length > 5}
                            />
                        )}

                        <div className="flex items-center gap-1.5">
                            <Input
                                type="date"
                                value={tanggalDari}
                                onChange={(e) => {
                                    setSelectedActivity(null);
                                    setTanggalDari(e.target.value);
                                }}
                                className="h-8 w-[135px] text-xs"
                                title="Tanggal Dari"
                            />
                            <span className="text-xs text-neutral-400">s/d</span>
                            <Input
                                type="date"
                                value={tanggalSampai}
                                onChange={(e) => {
                                    setSelectedActivity(null);
                                    setTanggalSampai(e.target.value);
                                }}
                                className="h-8 w-[135px] text-xs"
                                title="Tanggal Sampai"
                            />
                        </div>

                        {isFiltered && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleResetFilters}
                                className="h-8 px-2 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
                            >
                                <X className="mr-1 size-3" />
                                Reset
                            </Button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="gap-1.5 text-xs font-medium">
                            <MapPin className="size-3.5 text-rose-500" />
                            <span>{filteredActivities.length} titik lokasi</span>
                        </Badge>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleCenterMap}
                            className="h-8 gap-1.5 text-xs"
                            title="Pusatkan peta ke seluruh titik BTL"
                        >
                            <Compass className="size-3.5" />
                            Pusatkan
                        </Button>
                    </div>
                </div>

                {/* Map Container */}
                <div className="relative w-full" style={{ height }}>
                    <div ref={mapContainerRef} className="size-full z-0" />

                    {/* Hint badge */}
                    <div className="pointer-events-none absolute top-3 right-3 z-[400] hidden sm:flex items-center gap-1.5 rounded-full border border-neutral-200/80 bg-white/95 px-3 py-1 text-[11px] font-medium text-neutral-600 shadow-sm backdrop-blur-xs dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-300">
                        <MapPin className="size-3 text-rose-500" />
                        Hover atau klik pinpoint untuk detail & foto kegiatan
                    </div>

                    {/* Empty overlay */}
                    {filteredActivities.length === 0 && (
                        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center p-4">
                            <div className="rounded-xl border bg-white/95 px-5 py-4 text-center shadow-md backdrop-blur-xs dark:bg-neutral-900/95">
                                <MapPin className="mx-auto mb-1.5 size-6 text-neutral-400" />
                                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                                    Belum ada titik lokasi BTL yang ditampilkan
                                </p>
                                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                    {activities.length === 0
                                        ? 'Tambahkan kegiatan BTL dengan koordinat GPS agar muncul di peta.'
                                        : 'Sesuaikan filter pencarian untuk melihat titik lokasi BTL.'}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Floating Detail Card on Pinpoint Click */}
                    {selectedActivity && (
                        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-96 z-[500] rounded-xl border border-neutral-200 bg-white/98 shadow-xl backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95 overflow-hidden">
                            {/* Photo Header */}
                            {selectedActivity.foto_url ? (
                                <div className="relative h-44 w-full bg-neutral-100 dark:bg-neutral-900 group">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setLightboxImage({
                                                url: selectedActivity.foto_url!,
                                                title: `${selectedActivity.nama_kegiatan} (${formatDateIndo(selectedActivity.tanggal_kegiatan)})`,
                                            })
                                        }
                                        className="block size-full text-left"
                                        title="Klik untuk memperbesar foto"
                                    >
                                        <img
                                            src={selectedActivity.foto_url}
                                            alt={selectedActivity.nama_kegiatan}
                                            className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                                        />
                                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                                            <Maximize2 className="size-3" />
                                            Perbesar Foto
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedActivity(null)}
                                        className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition-colors"
                                        title="Tutup detail"
                                    >
                                        <X className="size-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between border-b px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900">
                                    <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                                        <ImageIcon className="size-4" />
                                        <span>Tidak ada foto</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedActivity(null)}
                                        className="rounded-full p-1 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
                                        title="Tutup detail"
                                    >
                                        <X className="size-4" />
                                    </button>
                                </div>
                            )}

                            {/* Details Body */}
                            <div className="p-4 space-y-3 text-xs">
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                                            {selectedActivity.nama_kegiatan}
                                        </h3>
                                        <Badge variant="outline" className="shrink-0 text-[10px] py-0">
                                            <Calendar className="mr-1 size-3" />
                                            {formatDateIndo(selectedActivity.tanggal_kegiatan)}
                                        </Badge>
                                    </div>
                                    <div className="mt-1 flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
                                        <Building2 className="size-3.5 text-neutral-400 shrink-0" />
                                        <span className="font-medium">
                                            {selectedActivity.dealer?.nama_dealer || '-'}
                                            {selectedActivity.dealer?.kode_dealer
                                                ? ` (${selectedActivity.dealer.kode_dealer})`
                                                : ''}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-1 rounded-lg border bg-neutral-50/80 p-2.5 dark:bg-neutral-900/60">
                                    <div className="flex items-start gap-1.5 text-neutral-700 dark:text-neutral-200">
                                        <MapPin className="size-3.5 text-rose-500 shrink-0 mt-0.5" />
                                        <div className="space-y-0.5">
                                            {selectedActivity.kabupaten && (
                                                <p className="font-semibold">{selectedActivity.kabupaten}</p>
                                            )}
                                            <p className="text-neutral-600 dark:text-neutral-400">
                                                {selectedActivity.lokasi}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300 pt-0.5">
                                        <Bike className="size-3.5 text-neutral-400 shrink-0" />
                                        <span>{selectedActivity.unit_display}</span>
                                    </div>
                                </div>

                                {/* Metrics */}
                                <div className="grid grid-cols-3 gap-2 text-center">
                                    <div className="rounded-lg border bg-indigo-50/60 p-2 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                                        <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                                            <Users className="size-3" />
                                            DB / Leads
                                        </div>
                                        <p className="mt-0.5 text-sm font-bold text-indigo-900 dark:text-indigo-100">
                                            {formatNumber(selectedActivity.db_leads)}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border bg-amber-50/60 p-2 dark:border-amber-900/50 dark:bg-amber-950/30">
                                        <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                            <Flame className="size-3" />
                                            Hot Prospek
                                        </div>
                                        <p className="mt-0.5 text-sm font-bold text-amber-900 dark:text-amber-100">
                                            {formatNumber(selectedActivity.hot_prospek)}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border bg-emerald-50/60 p-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                                        <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                                            <Handshake className="size-3" />
                                            Deal
                                        </div>
                                        <p className="mt-0.5 text-sm font-bold text-emerald-900 dark:text-emerald-100">
                                            {formatNumber(selectedActivity.deal)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-1 border-t">
                                    {selectedActivity.latitude != null && selectedActivity.longitude != null ? (
                                        <a
                                            href={`https://www.google.com/maps?q=${selectedActivity.latitude},${selectedActivity.longitude}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
                                        >
                                            <ExternalLink className="size-3.5" />
                                            Buka di Google Maps
                                        </a>
                                    ) : (
                                        <span />
                                    )}
                                    {selectedActivity.foto_url && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setLightboxImage({
                                                    url: selectedActivity.foto_url!,
                                                    title: `${selectedActivity.nama_kegiatan} (${formatDateIndo(selectedActivity.tanggal_kegiatan)})`,
                                                })
                                            }
                                            className="h-7 gap-1 text-xs"
                                        >
                                            <Maximize2 className="size-3" />
                                            Lihat Foto
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </Card>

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
