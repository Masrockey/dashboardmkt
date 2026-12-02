import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Bike,
    Building2,
    Calendar,
    CalendarDays,
    Camera,
    CheckCircle2,
    ClipboardList,
    ExternalLink,
    Eye,
    Flame,
    Handshake,
    Image as ImageIcon,
    MapPin,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    Upload,
    Users,
    X,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import LocationPickerMap, {
    type LocationSelectResult,
} from '@/components/location-picker-map';
import LocationPreviewMap from '@/components/location-preview-map';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { extractGpsFromImage } from '@/lib/exif-gps';
import { dashboard } from '@/routes';
import btlRoute from '@/routes/btl';
import type { BtlActivityItem, Dealer, PaginatedBtlActivities } from '@/types';

interface BtlIndexProps {
    activities: PaginatedBtlActivities;
    dealers: Array<Pick<Dealer, 'id' | 'kode_dealer' | 'nama_dealer'>>;
    kabupatenList?: string[];
    stats: {
        total_kegiatan: number;
        total_leads: number;
        total_hot_prospek: number;
        total_deal: number;
    };
    isDealer: boolean;
    dealerId?: number | null;
    can: {
        write: boolean;
        delete: boolean;
    };
    filters: {
        search?: string;
        dealer_id?: string;
        kabupaten?: string;
        tanggal_dari?: string;
        tanggal_sampai?: string;
    };
}

interface BtlFormState {
    dealer_id: string;
    foto: File | null;
    nama_kegiatan: string;
    tanggal_kegiatan: string;
    lokasi: string;
    kabupaten: string;
    latitude: string;
    longitude: string;
    unit_display: string;
    db_leads: string;
    hot_prospek: string;
    deal: string;
}

type GpsExtractStatus =
    | { state: 'idle' }
    | { state: 'loading'; message: string }
    | { state: 'found'; latitude: number; longitude: number; message: string }
    | { state: 'missing'; message: string };

function getCsrfToken(): string {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
    return meta?.content ?? '';
}

function getTodayDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDate(dateStr?: string | null): string {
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

function matchKabupatenFromList(raw: string, list: string[]): string {
    if (!raw) return '';
    const clean = raw.toLowerCase().replace(/^(kabupaten|kab\.|kota)\s+/i, '').trim();
    const found = list.find((k) => {
        const itemClean = k.toLowerCase().replace(/^(kabupaten|kab\.|kota)\s+/i, '').trim();
        return itemClean === clean || k.toLowerCase().includes(clean) || clean.includes(itemClean);
    });
    return found || raw;
}

export default function BtlIndex({
    activities,
    dealers = [],
    kabupatenList = [],
    stats,
    isDealer,
    dealerId,
    can,
    filters,
}: BtlIndexProps) {
    const defaultDealerVal = useMemo(() => {
        if (isDealer) {
            if (dealerId) return String(dealerId);
            if (dealers[0]?.id) return String(dealers[0].id);
        }
        return '';
    }, [isDealer, dealerId, dealers]);

    const lockedDealer = useMemo(
        () => dealers.find((d) => String(d.id) === defaultDealerVal) ?? dealers[0] ?? null,
        [dealers, defaultDealerVal],
    );

    // Filter state
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedDealerFilter, setSelectedDealerFilter] = useState(filters.dealer_id || 'all');
    const [selectedKabupatenFilter, setSelectedKabupatenFilter] = useState(filters.kabupaten || 'all');
    const [tanggalDariFilter, setTanggalDariFilter] = useState(filters.tanggal_dari || '');
    const [tanggalSampaiFilter, setTanggalSampaiFilter] = useState(filters.tanggal_sampai || '');

    // Modal state
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedActivity, setSelectedActivity] = useState<BtlActivityItem | null>(null);
    const [detailActivity, setDetailActivity] = useState<BtlActivityItem | null>(null);
    const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

    // Photo preview & GPS state
    const createFotoInput = useRef<HTMLInputElement>(null);
    const editFotoInput = useRef<HTMLInputElement>(null);
    const createCameraInput = useRef<HTMLInputElement>(null);
    const editCameraInput = useRef<HTMLInputElement>(null);
    const [createPreview, setCreatePreview] = useState<string | null>(null);
    const [editPreview, setEditPreview] = useState<string | null>(null);
    const [createGpsStatus, setCreateGpsStatus] = useState<GpsExtractStatus>({ state: 'idle' });
    const [editGpsStatus, setEditGpsStatus] = useState<GpsExtractStatus>({ state: 'idle' });
    const [showCreateMapPicker, setShowCreateMapPicker] = useState(false);
    const [showEditMapPicker, setShowEditMapPicker] = useState(false);

    // Live camera state
    const [activeCameraMode, setActiveCameraMode] = useState<'create' | 'edit' | null>(null);
    const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
    const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [isCameraStarting, setIsCameraStarting] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const cameraStreamRef = useRef<MediaStream | null>(null);

    // Inertia forms
    const createForm = useForm<BtlFormState>({
        dealer_id: defaultDealerVal,
        foto: null,
        nama_kegiatan: '',
        tanggal_kegiatan: getTodayDateString(),
        lokasi: '',
        kabupaten: '',
        latitude: '',
        longitude: '',
        unit_display: '',
        db_leads: '0',
        hot_prospek: '0',
        deal: '0',
    });

    const editForm = useForm<BtlFormState>({
        dealer_id: defaultDealerVal,
        foto: null,
        nama_kegiatan: '',
        tanggal_kegiatan: '',
        lokasi: '',
        kabupaten: '',
        latitude: '',
        longitude: '',
        unit_display: '',
        db_leads: '0',
        hot_prospek: '0',
        deal: '0',
    });

    const deleteForm = useForm({});

    const stopCamera = () => {
        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach((track) => track.stop());
            cameraStreamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraStream(null);
        setActiveCameraMode(null);
        setIsCameraStarting(false);
        setCameraError(null);
    };

    useEffect(() => {
        if (activeCameraMode && cameraStream && videoRef.current) {
            videoRef.current.srcObject = cameraStream;
            void videoRef.current.play().catch(() => {});
        }
    }, [activeCameraMode, cameraStream]);

    useEffect(() => {
        return () => {
            if (cameraStreamRef.current) {
                cameraStreamRef.current.getTracks().forEach((track) => track.stop());
                cameraStreamRef.current = null;
            }
        };
    }, []);

    const isFiltered =
        searchQuery !== '' ||
        (!isDealer && selectedDealerFilter !== 'all') ||
        selectedKabupatenFilter !== 'all' ||
        tanggalDariFilter !== '' ||
        tanggalSampaiFilter !== '';

    const handleFilterSubmit = (e?: FormEvent) => {
        if (e) e.preventDefault();
        router.get(
            btlRoute.index.url({
                query: {
                    search: searchQuery || undefined,
                    dealer_id: !isDealer && selectedDealerFilter !== 'all' ? selectedDealerFilter : undefined,
                    kabupaten: selectedKabupatenFilter !== 'all' ? selectedKabupatenFilter : undefined,
                    tanggal_dari: tanggalDariFilter || undefined,
                    tanggal_sampai: tanggalSampaiFilter || undefined,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleResetFilters = () => {
        setSearchQuery('');
        setSelectedDealerFilter('all');
        setSelectedKabupatenFilter('all');
        setTanggalDariFilter('');
        setTanggalSampaiFilter('');
        router.get(btlRoute.index.url(), {}, { preserveState: true, preserveScroll: true });
    };

    /**
     * Populate coordinates, reverse-geocode into Alamat & Kabupaten, and update GPS status.
     */
    const applyCoordinatesAndReverseGeocode = async (
        latitude: number,
        longitude: number,
        sourceLabel: string,
        form: typeof createForm,
        setGpsStatus: (status: GpsExtractStatus) => void,
    ) => {
        const latStr = latitude.toFixed(6);
        const lonStr = longitude.toFixed(6);
        const coordFallback = `${latStr}, ${lonStr}`;

        form.setData((prev) => ({
            ...prev,
            latitude: latStr,
            longitude: lonStr,
            lokasi: coordFallback,
        }));

        setGpsStatus({
            state: 'loading',
            message: `Koordinat GPS ditemukan (${latStr}, ${lonStr}). Mengambil alamat & kabupaten...`,
        });

        try {
            const revRes = await fetch(`/api/geocode/reverse?lat=${latStr}&lon=${lonStr}`, {
                headers: { Accept: 'application/json' },
            });

            if (revRes.ok) {
                const revData = await revRes.json();
                const addressParts = [
                    revData.detail_alamat || null,
                    revData.kecamatan ? `Kec. ${revData.kecamatan}` : null,
                ].filter((part): part is string => Boolean(part));

                const resolvedLokasi = addressParts.length > 0 ? addressParts.join(', ') : coordFallback;
                const resolvedKabupaten = revData.kabupaten
                    ? matchKabupatenFromList(revData.kabupaten, kabupatenList)
                    : '';

                form.setData((prev) => ({
                    ...prev,
                    latitude: latStr,
                    longitude: lonStr,
                    lokasi: resolvedLokasi,
                    kabupaten: resolvedKabupaten || prev.kabupaten,
                }));
            }
        } catch {
            // Keep coordinate fallback string in lokasi
        }

        setGpsStatus({
            state: 'found',
            latitude,
            longitude,
            message: `${sourceLabel} (${latStr}, ${lonStr})`,
        });
    };

    /**
     * Fetch live GPS coordinates from browser/device geolocation (used when taking photo via camera).
     */
    const resolveDeviceGpsAndAddress = (
        form: typeof createForm,
        setGpsStatus: (status: GpsExtractStatus) => void,
    ) => {
        if (!navigator.geolocation) {
            setGpsStatus({
                state: 'missing',
                message: 'Browser tidak mendukung GPS perangkat. Silakan isi alamat atau pilih titik di peta.',
            });
            return;
        }

        setGpsStatus({
            state: 'loading',
            message: 'Mengambil lokasi GPS perangkat secara otomatis...',
        });

        navigator.geolocation.getCurrentPosition(
            (position) => {
                void applyCoordinatesAndReverseGeocode(
                    position.coords.latitude,
                    position.coords.longitude,
                    'Lokasi otomatis terisi dari GPS kamera/perangkat',
                    form,
                    setGpsStatus,
                );
            },
            (err) => {
                let message = 'Gagal mengambil GPS perangkat. Silakan isi alamat manual atau pilih dari peta.';
                if (err.code === err.PERMISSION_DENIED) {
                    message = 'Izin lokasi GPS ditolak oleh browser. Aktifkan izin lokasi atau pilih titik lokasi di peta.';
                } else if (err.code === err.TIMEOUT) {
                    message = 'Waktu pencarian GPS perangkat habis. Silakan isi alamat manual atau pilih dari peta.';
                }
                setGpsStatus({ state: 'missing', message });
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 30000,
            },
        );
    };

    /**
     * Extract GPS coordinates from uploaded photo (client-side EXIF + server fallback)
     * and reverse-geocode into Alamat & Kabupaten.
     */
    const resolvePhotoGpsAndAddress = async (
        file: File,
        form: typeof createForm,
        setGpsStatus: (status: GpsExtractStatus) => void,
        fallbackToDeviceGps = false,
    ) => {
        setGpsStatus({ state: 'loading', message: 'Membaca data GPS dari foto...' });

        let coords = await extractGpsFromImage(file);

        // Fallback to server-side PHP exif_read_data if browser parser didn't find GPS
        if (!coords) {
            try {
                const payload = new FormData();
                payload.append('foto', file);

                const res = await fetch(btlRoute.extractExif.url(), {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: payload,
                });

                if (res.ok) {
                    const json = await res.json();
                    if (json.has_gps && json.latitude != null && json.longitude != null) {
                        coords = {
                            latitude: Number(json.latitude),
                            longitude: Number(json.longitude),
                        };
                    }
                }
            } catch {
                // Ignore fallback failure; handled below as missing GPS
            }
        }

        if (!coords) {
            if (fallbackToDeviceGps) {
                resolveDeviceGpsAndAddress(form, setGpsStatus);
                return;
            }
            setGpsStatus({
                state: 'missing',
                message: 'Foto tidak memiliki metadata GPS. Silakan isi lokasi secara manual atau pilih dari peta.',
            });
            return;
        }

        await applyCoordinatesAndReverseGeocode(
            coords.latitude,
            coords.longitude,
            'Lokasi otomatis terisi dari GPS foto',
            form,
            setGpsStatus,
        );
    };

    const startCamera = async (mode: 'create' | 'edit', facing: 'environment' | 'user' = cameraFacingMode) => {
        setCameraError(null);

        if (!navigator.mediaDevices?.getUserMedia) {
            const fallbackInput = mode === 'create' ? createCameraInput.current : editCameraInput.current;
            fallbackInput?.click();
            return;
        }

        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach((track) => track.stop());
            cameraStreamRef.current = null;
        }

        setIsCameraStarting(true);
        setActiveCameraMode(mode);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: facing } },
                audio: false,
            });
            cameraStreamRef.current = stream;
            setCameraStream(stream);
            setCameraFacingMode(facing);
            setIsCameraStarting(false);
        } catch (err) {
            stopCamera();
            if (err instanceof DOMException && err.name === 'NotAllowedError') {
                setCameraError('Izin akses kamera ditolak. Izinkan kamera di browser atau gunakan Upload Foto.');
                return;
            }
            const fallbackInput = mode === 'create' ? createCameraInput.current : editCameraInput.current;
            fallbackInput?.click();
        }
    };

    const captureFromCamera = (mode: 'create' | 'edit') => {
        const video = videoRef.current;
        if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
            (blob) => {
                if (!blob) return;
                const file = new File([blob], `btl-kamera-${Date.now()}.jpg`, { type: 'image/jpeg' });
                const previewUrl = URL.createObjectURL(file);

                stopCamera();

                if (mode === 'create') {
                    createForm.setData('foto', file);
                    setCreatePreview(previewUrl);
                    resolveDeviceGpsAndAddress(createForm, setCreateGpsStatus);
                } else {
                    editForm.setData('foto', file);
                    setEditPreview(previewUrl);
                    resolveDeviceGpsAndAddress(editForm, setEditGpsStatus);
                }
            },
            'image/jpeg',
            0.9,
        );
    };

    const handleCameraFallbackChange = (
        mode: 'create' | 'edit',
        e: ChangeEvent<HTMLInputElement>,
    ) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;

        const previewUrl = URL.createObjectURL(file);
        if (mode === 'create') {
            createForm.setData('foto', file);
            setCreatePreview(previewUrl);
            void resolvePhotoGpsAndAddress(file, createForm, setCreateGpsStatus, true);
        } else {
            editForm.setData('foto', file);
            setEditPreview(previewUrl);
            void resolvePhotoGpsAndAddress(file, editForm, setEditGpsStatus, true);
        }
    };

    // Create handlers
    const handleOpenCreate = () => {
        stopCamera();
        createForm.setData({
            dealer_id: defaultDealerVal,
            foto: null,
            nama_kegiatan: '',
            tanggal_kegiatan: getTodayDateString(),
            lokasi: '',
            kabupaten: '',
            latitude: '',
            longitude: '',
            unit_display: '',
            db_leads: '0',
            hot_prospek: '0',
            deal: '0',
        });
        createForm.clearErrors();
        setCreatePreview(null);
        setCreateGpsStatus({ state: 'idle' });
        setShowCreateMapPicker(false);
        if (createFotoInput.current) createFotoInput.current.value = '';
        if (createCameraInput.current) createCameraInput.current.value = '';
        setIsCreateOpen(true);
    };

    const handleCreatePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        createForm.setData('foto', file);
        setCreatePreview(file ? URL.createObjectURL(file) : null);

        if (file) {
            void resolvePhotoGpsAndAddress(file, createForm, setCreateGpsStatus);
        } else {
            setCreateGpsStatus({ state: 'idle' });
        }
    };

    const handleClearCreatePhoto = () => {
        createForm.setData('foto', null);
        setCreatePreview(null);
        setCreateGpsStatus({ state: 'idle' });
        if (createFotoInput.current) createFotoInput.current.value = '';
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        createForm.post(btlRoute.store.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
                setCreatePreview(null);
                setCreateGpsStatus({ state: 'idle' });
            },
        });
    };

    // Edit handlers
    const handleOpenEdit = (item: BtlActivityItem) => {
        stopCamera();
        setSelectedActivity(item);
        editForm.setData({
            dealer_id: isDealer ? defaultDealerVal : String(item.dealer_id),
            foto: null,
            nama_kegiatan: item.nama_kegiatan,
            tanggal_kegiatan: item.tanggal_kegiatan ? item.tanggal_kegiatan.split('T')[0] : '',
            lokasi: item.lokasi,
            kabupaten: item.kabupaten ? matchKabupatenFromList(item.kabupaten, kabupatenList) : '',
            latitude: item.latitude != null ? String(item.latitude) : '',
            longitude: item.longitude != null ? String(item.longitude) : '',
            unit_display: item.unit_display,
            db_leads: String(item.db_leads ?? 0),
            hot_prospek: String(item.hot_prospek ?? 0),
            deal: String(item.deal ?? 0),
        });
        editForm.clearErrors();
        setEditPreview(null);
        setEditGpsStatus({ state: 'idle' });
        setShowEditMapPicker(false);
        if (editFotoInput.current) editFotoInput.current.value = '';
        if (editCameraInput.current) editCameraInput.current.value = '';
        setIsEditOpen(true);
    };

    const handleEditPhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        editForm.setData('foto', file);
        setEditPreview(file ? URL.createObjectURL(file) : null);

        if (file) {
            void resolvePhotoGpsAndAddress(file, editForm, setEditGpsStatus);
        } else {
            setEditGpsStatus({ state: 'idle' });
        }
    };

    const handleClearEditPhoto = () => {
        editForm.setData('foto', null);
        setEditPreview(null);
        setEditGpsStatus({ state: 'idle' });
        if (editFotoInput.current) editFotoInput.current.value = '';
    };

    const handleEditSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedActivity) return;

        editForm.transform((data) => ({
            ...data,
            _method: 'PUT',
        }));

        editForm.post(btlRoute.update.url(selectedActivity.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setIsEditOpen(false);
                setSelectedActivity(null);
                setEditPreview(null);
                setEditGpsStatus({ state: 'idle' });
            },
        });
    };

    // Delete handlers
    const handleOpenDelete = (item: BtlActivityItem) => {
        setSelectedActivity(item);
        setIsDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!selectedActivity) return;
        deleteForm.delete(btlRoute.destroy.url(selectedActivity.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleteOpen(false);
                setSelectedActivity(null);
            },
        });
    };

    const handleMapLocationSelect = (
        form: typeof createForm,
        setGpsStatus: (status: GpsExtractStatus) => void,
        result: LocationSelectResult,
    ) => {
        const parts = [
            result.detailAlamat || null,
            result.kecamatan ? `Kec. ${result.kecamatan}` : null,
        ].filter((part): part is string => Boolean(part));

        const latStr = result.latitude.toFixed(6);
        const lonStr = result.longitude.toFixed(6);
        const matchedKab = result.kabupaten
            ? matchKabupatenFromList(result.kabupaten, kabupatenList)
            : '';

        form.setData((prev) => ({
            ...prev,
            latitude: latStr,
            longitude: lonStr,
            lokasi: parts.length > 0 ? parts.join(', ') : `${latStr}, ${lonStr}`,
            kabupaten: matchedKab || prev.kabupaten,
        }));

        setGpsStatus({
            state: 'found',
            latitude: result.latitude,
            longitude: result.longitude,
            message: `Titik lokasi dipilih dari peta (${latStr}, ${lonStr})`,
        });
    };

    const renderFormFields = (
        mode: 'create' | 'edit',
        form: typeof createForm,
        fotoInputRef: RefObject<HTMLInputElement | null>,
        cameraInputRef: RefObject<HTMLInputElement | null>,
        previewUrl: string | null,
        existingFotoUrl: string | null | undefined,
        onPhotoChange: (e: ChangeEvent<HTMLInputElement>) => void,
        onClearPhoto: () => void,
        gpsStatus: GpsExtractStatus,
        setGpsStatus: (status: GpsExtractStatus) => void,
        showMapPicker: boolean,
        setShowMapPicker: (val: boolean) => void,
    ) => {
        const prefix = mode;
        const activePhotoUrl = previewUrl || existingFotoUrl || null;
        const parsedLat = form.data.latitude ? Number(form.data.latitude) : null;
        const parsedLon = form.data.longitude ? Number(form.data.longitude) : null;

        return (
            <div className="space-y-4 py-1">
                {/* Nama Dealer */}
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`${prefix}_dealer_id`}>
                            Nama Dealer <span className="text-red-500">*</span>
                        </Label>
                    </div>

                    {isDealer ? (
                        <div className="flex items-center gap-2 rounded-md border bg-neutral-50 px-3 py-2 text-sm text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                            <Building2 className="size-4 text-neutral-400 shrink-0" />
                            <span className="font-medium">
                                {lockedDealer
                                    ? `${lockedDealer.nama_dealer} (${lockedDealer.kode_dealer})`
                                    : 'Dealer akun tidak ditemukan'}
                            </span>
                        </div>
                    ) : (
                        <Select
                            value={form.data.dealer_id}
                            onValueChange={(value) => form.setData('dealer_id', value)}
                            disabled={form.processing}
                        >
                            <SelectTrigger id={`${prefix}_dealer_id`}>
                                <SelectValue placeholder="Pilih Dealer..." />
                            </SelectTrigger>
                            <SelectContent>
                                {dealers.map((dealer) => (
                                    <SelectItem key={dealer.id} value={String(dealer.id)}>
                                        {dealer.nama_dealer} ({dealer.kode_dealer})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                    <InputError message={form.errors.dealer_id} />
                </div>

                {/* Upload Foto atau Foto dengan Kamera */}
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label htmlFor={`${prefix}_foto`}>
                            Foto Kegiatan{' '}
                            {mode === 'create' ? (
                                <span className="text-red-500">*</span>
                            ) : (
                                <span className="text-xs font-normal text-neutral-400">(Opsional saat edit)</span>
                            )}
                        </Label>

                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    stopCamera();
                                    fotoInputRef.current?.click();
                                }}
                                disabled={form.processing}
                                className="h-8 gap-1.5 text-xs"
                            >
                                <Upload className="size-3.5" />
                                Upload Foto
                            </Button>
                            <Button
                                type="button"
                                variant={activeCameraMode === mode ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => {
                                    if (activeCameraMode === mode) {
                                        stopCamera();
                                    } else {
                                        void startCamera(mode);
                                    }
                                }}
                                disabled={form.processing}
                                className="h-8 gap-1.5 text-xs border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-950/40"
                            >
                                <Camera className="size-3.5" />
                                {activeCameraMode === mode ? 'Tutup Kamera' : 'Foto dengan Kamera'}
                            </Button>
                        </div>
                    </div>

                    <div className="rounded-xl border bg-neutral-50/70 p-3 space-y-2.5 dark:bg-neutral-900/40">
                        {/* Hidden camera fallback input for mobile / devices without live stream */}
                        <input
                            ref={cameraInputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => handleCameraFallbackChange(mode, e)}
                            className="hidden"
                            disabled={form.processing}
                        />

                        {/* Hidden file upload input */}
                        <input
                            ref={fotoInputRef}
                            id={`${prefix}_foto`}
                            type="file"
                            accept="image/jpeg,image/png,image/jpg,image/webp"
                            onChange={onPhotoChange}
                            className="hidden"
                            disabled={form.processing}
                        />

                        {activeCameraMode === mode ? (
                            <div className="space-y-3">
                                <div className="relative overflow-hidden rounded-lg border bg-black flex items-center justify-center min-h-56">
                                    {isCameraStarting && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white text-xs bg-black/70 z-10">
                                            <Spinner className="size-5" />
                                            <span>Membuka kamera...</span>
                                        </div>
                                    )}
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        playsInline
                                        muted
                                        className="w-full max-h-64 object-cover"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                const nextFacing = cameraFacingMode === 'environment' ? 'user' : 'environment';
                                                void startCamera(mode, nextFacing);
                                            }}
                                            disabled={isCameraStarting}
                                            className="h-8 gap-1.5 text-xs"
                                        >
                                            <RefreshCw className="size-3.5" />
                                            Putar Kamera
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={stopCamera}
                                            className="h-8 text-xs text-neutral-600"
                                        >
                                            Batal
                                        </Button>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => captureFromCamera(mode)}
                                        disabled={isCameraStarting}
                                        className="h-8 gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                                    >
                                        <Camera className="size-3.5" />
                                        Ambil Foto & Lokasi
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div
                                onClick={() => fotoInputRef.current?.click()}
                                className="relative flex min-h-36 flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 text-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
                            >
                                {activePhotoUrl ? (
                                    <div className="space-y-2">
                                        <img
                                            src={activePhotoUrl}
                                            alt="Preview Foto BTL"
                                            className="max-h-44 rounded-md object-contain mx-auto border"
                                        />
                                        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                            {previewUrl
                                                ? 'Foto baru dipilih. Klik area ini atau pilih kamera untuk mengganti.'
                                                : 'Foto tersimpan. Klik area ini atau pilih kamera untuk mengganti.'}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2 py-2">
                                        <div className="flex items-center gap-3 text-neutral-400">
                                            <Upload className="size-7" />
                                            <span className="text-xs text-neutral-300">/</span>
                                            <Camera className="size-7" />
                                        </div>
                                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                            <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                                Klik untuk Upload Foto
                                            </span>{' '}
                                            atau gunakan tombol <span className="font-medium text-blue-600 dark:text-blue-400">Foto dengan Kamera</span>
                                            <p className="text-[11px] mt-1 text-neutral-400">
                                                JPG, JPEG, PNG, WEBP (Maks. 5MB) • Kamera otomatis mengambil lokasi GPS Anda
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {cameraError && (
                            <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                                <Camera className="size-4 shrink-0" />
                                <span>{cameraError}</span>
                            </div>
                        )}

                        {previewUrl && (
                            <div className="flex justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={onClearPhoto}
                                    className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                    <X className="mr-1 size-3.5" />
                                    Batalkan pilihan foto baru
                                </Button>
                            </div>
                        )}

                        {gpsStatus.state === 'loading' && (
                            <div className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                                <Spinner className="size-3.5 shrink-0" />
                                <span>{gpsStatus.message}</span>
                            </div>
                        )}

                        {gpsStatus.state === 'found' && (
                            <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="size-4 shrink-0" />
                                    <span>{gpsStatus.message}</span>
                                </div>
                                <a
                                    href={`https://www.google.com/maps?q=${gpsStatus.latitude},${gpsStatus.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium underline shrink-0"
                                >
                                    <ExternalLink className="size-3" />
                                    Maps
                                </a>
                            </div>
                        )}

                        {gpsStatus.state === 'missing' && (
                            <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                                <MapPin className="size-4 shrink-0" />
                                <span>{gpsStatus.message}</span>
                            </div>
                        )}
                    </div>
                    <InputError message={form.errors.foto} />
                </div>

                {/* Nama Kegiatan & Tanggal Kegiatan */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                        <Label htmlFor={`${prefix}_nama_kegiatan`}>
                            Nama Kegiatan <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id={`${prefix}_nama_kegiatan`}
                            placeholder="Contoh: Grebek Pasar Pagi / Roadshow Kampung"
                            value={form.data.nama_kegiatan}
                            onChange={(e) => form.setData('nama_kegiatan', e.target.value)}
                            disabled={form.processing}
                        />
                        <InputError message={form.errors.nama_kegiatan} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor={`${prefix}_tanggal_kegiatan`}>
                            Tanggal Kegiatan <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id={`${prefix}_tanggal_kegiatan`}
                            type="date"
                            value={form.data.tanggal_kegiatan}
                            onChange={(e) => form.setData('tanggal_kegiatan', e.target.value)}
                            disabled={form.processing}
                        />
                        <InputError message={form.errors.tanggal_kegiatan} />
                    </div>
                </div>

                {/* Lokasi Kegiatan: Alamat, Kabupaten, Koordinat Lat Long */}
                <div className="rounded-xl border bg-neutral-50/70 p-3.5 space-y-3 dark:bg-neutral-900/40">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-neutral-800 dark:text-neutral-200">
                            <MapPin className="size-4 text-red-500" />
                            <span>Lokasi Kegiatan</span>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowMapPicker(!showMapPicker)}
                            className="h-7 gap-1.5 text-xs"
                        >
                            <MapPin className="size-3.5 text-red-500" />
                            {showMapPicker ? 'Tutup Peta' : 'Pilih / Sesuaikan di Peta'}
                        </Button>
                    </div>

                    {/* Alamat */}
                    <div className="space-y-1.5">
                        <Label htmlFor={`${prefix}_lokasi`}>
                            Alamat <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id={`${prefix}_lokasi`}
                            placeholder="Otomatis terisi dari GPS foto atau ketik alamat lengkap..."
                            value={form.data.lokasi}
                            onChange={(e) => form.setData('lokasi', e.target.value)}
                            disabled={form.processing}
                        />
                        <InputError message={form.errors.lokasi} />
                    </div>

                    {/* Kabupaten / Kota */}
                    <div className="space-y-1.5">
                        <Label htmlFor={`${prefix}_kabupaten`}>Kabupaten / Kota</Label>
                        {kabupatenList.length > 0 ? (
                            <Select
                                value={form.data.kabupaten || 'none'}
                                onValueChange={(value) => form.setData('kabupaten', value === 'none' ? '' : value)}
                                disabled={form.processing}
                            >
                                <SelectTrigger id={`${prefix}_kabupaten`}>
                                    <SelectValue placeholder="Pilih Kabupaten / Kota..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Pilih Kabupaten / Kota...</SelectItem>
                                    {form.data.kabupaten && !kabupatenList.includes(form.data.kabupaten) && (
                                        <SelectItem value={form.data.kabupaten}>{form.data.kabupaten}</SelectItem>
                                    )}
                                    {kabupatenList.map((kab) => (
                                        <SelectItem key={kab} value={kab}>
                                            {kab}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        ) : (
                            <Input
                                id={`${prefix}_kabupaten`}
                                placeholder="Contoh: KOTA MATARAM"
                                value={form.data.kabupaten}
                                onChange={(e) => form.setData('kabupaten', e.target.value)}
                                disabled={form.processing}
                            />
                        )}
                        <InputError message={form.errors.kabupaten} />
                    </div>

                    {/* Koordinat Latitude & Longitude */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                                Koordinat (Lat / Long)
                            </span>
                            {parsedLat !== null && parsedLon !== null && !Number.isNaN(parsedLat) && !Number.isNaN(parsedLon) && (
                                <a
                                    href={`https://www.google.com/maps?q=${parsedLat},${parsedLon}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline dark:text-blue-400"
                                >
                                    <ExternalLink className="size-3" />
                                    Buka di Google Maps
                                </a>
                            )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label htmlFor={`${prefix}_latitude`} className="text-xs text-neutral-500">
                                    Latitude
                                </Label>
                                <Input
                                    id={`${prefix}_latitude`}
                                    type="number"
                                    step="any"
                                    placeholder="Contoh: -8.583333"
                                    value={form.data.latitude}
                                    onChange={(e) => form.setData('latitude', e.target.value)}
                                    disabled={form.processing}
                                />
                                <InputError message={form.errors.latitude} />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor={`${prefix}_longitude`} className="text-xs text-neutral-500">
                                    Longitude
                                </Label>
                                <Input
                                    id={`${prefix}_longitude`}
                                    type="number"
                                    step="any"
                                    placeholder="Contoh: 116.116667"
                                    value={form.data.longitude}
                                    onChange={(e) => form.setData('longitude', e.target.value)}
                                    disabled={form.processing}
                                />
                                <InputError message={form.errors.longitude} />
                            </div>
                        </div>
                    </div>

                    {showMapPicker && (
                        <div className="pt-1">
                            <LocationPickerMap
                                initialLat={parsedLat}
                                initialLng={parsedLon}
                                showRadius={false}
                                height="250px"
                                onLocationSelect={(res) => handleMapLocationSelect(form, setGpsStatus, res)}
                            />
                        </div>
                    )}
                </div>

                {/* Unit Display */}
                <div className="space-y-1.5">
                    <Label htmlFor={`${prefix}_unit_display`}>
                        Unit Display <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id={`${prefix}_unit_display`}
                        placeholder="Contoh: BeAT, Scoopy, Vario 160 (3 Unit)"
                        value={form.data.unit_display}
                        onChange={(e) => form.setData('unit_display', e.target.value)}
                        disabled={form.processing}
                    />
                    <InputError message={form.errors.unit_display} />
                </div>

                {/* DB/Leads, Hot Prospek, Deal */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor={`${prefix}_db_leads`}>
                            DB / Leads <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id={`${prefix}_db_leads`}
                            type="number"
                            min={0}
                            step={1}
                            value={form.data.db_leads}
                            onChange={(e) => form.setData('db_leads', e.target.value)}
                            disabled={form.processing}
                        />
                        <InputError message={form.errors.db_leads} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor={`${prefix}_hot_prospek`}>
                            Hot Prospek <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id={`${prefix}_hot_prospek`}
                            type="number"
                            min={0}
                            step={1}
                            value={form.data.hot_prospek}
                            onChange={(e) => form.setData('hot_prospek', e.target.value)}
                            disabled={form.processing}
                        />
                        <InputError message={form.errors.hot_prospek} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor={`${prefix}_deal`}>
                            Deal <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id={`${prefix}_deal`}
                            type="number"
                            min={0}
                            step={1}
                            value={form.data.deal}
                            onChange={(e) => form.setData('deal', e.target.value)}
                            disabled={form.processing}
                        />
                        <InputError message={form.errors.deal} />
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
            <Head title="Input BTL" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                Input BTL
                            </h1>
                            <Badge variant="outline" className="font-normal">
                                Promosi BTL
                            </Badge>
                        </div>
                        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                            Catat aktivitas promosi Below The Line (BTL), dokumentasi foto ber-GPS, unit display, leads, hot prospek, dan deal.
                        </p>
                    </div>

                    {can.write && (
                        <Button onClick={handleOpenCreate} className="gap-2 self-start sm:self-auto">
                            <Plus className="size-4" />
                            Input BTL
                        </Button>
                    )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <Card className="border-sidebar-border/70 dark:border-sidebar-border">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    Total Kegiatan
                                </p>
                                <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                                    {formatNumber(stats.total_kegiatan)}
                                </p>
                            </div>
                            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                                <ClipboardList className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-sidebar-border/70 dark:border-sidebar-border">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    Total DB / Leads
                                </p>
                                <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                                    {formatNumber(stats.total_leads)}
                                </p>
                            </div>
                            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                                <Users className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-sidebar-border/70 dark:border-sidebar-border">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    Total Hot Prospek
                                </p>
                                <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
                                    {formatNumber(stats.total_hot_prospek)}
                                </p>
                            </div>
                            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                                <Flame className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-sidebar-border/70 dark:border-sidebar-border">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                    Total Deal
                                </p>
                                <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                    {formatNumber(stats.total_deal)}
                                </p>
                            </div>
                            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                                <Handshake className="size-5" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <form
                    onSubmit={handleFilterSubmit}
                    className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
                >
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                        <div className="relative w-full sm:w-64">
                            <Search className="text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 size-4 pointer-events-none" />
                            <Input
                                type="text"
                                placeholder="Cari kegiatan, lokasi, unit..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9 pr-9"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>

                        {!isDealer && (
                            <Select value={selectedDealerFilter} onValueChange={setSelectedDealerFilter}>
                                <SelectTrigger className="w-[200px]">
                                    <SelectValue placeholder="Semua Dealer" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Dealer</SelectItem>
                                    {dealers.map((dealer) => (
                                        <SelectItem key={dealer.id} value={String(dealer.id)}>
                                            {dealer.nama_dealer}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}

                        <Select value={selectedKabupatenFilter} onValueChange={setSelectedKabupatenFilter}>
                            <SelectTrigger className="w-[185px]">
                                <SelectValue placeholder="Semua Kabupaten" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Kabupaten</SelectItem>
                                {kabupatenList.map((kab) => (
                                    <SelectItem key={kab} value={kab}>
                                        {kab}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <div className="flex items-center gap-1.5">
                            <Input
                                type="date"
                                value={tanggalDariFilter}
                                onChange={(e) => setTanggalDariFilter(e.target.value)}
                                className="w-[150px]"
                                title="Tanggal Dari"
                            />
                            <span className="text-xs text-neutral-400">s/d</span>
                            <Input
                                type="date"
                                value={tanggalSampaiFilter}
                                onChange={(e) => setTanggalSampaiFilter(e.target.value)}
                                className="w-[150px]"
                                title="Tanggal Sampai"
                            />
                        </div>

                        <Button type="submit" variant="secondary">
                            Terapkan
                        </Button>

                        {isFiltered && (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={handleResetFilters}
                                className="text-xs text-neutral-500"
                            >
                                Reset
                            </Button>
                        )}
                    </div>
                </form>

                {/* Table */}
                <Card className="overflow-hidden py-0 shadow-xs border-sidebar-border/70 dark:border-sidebar-border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12 text-center">No</TableHead>
                                <TableHead className="w-20">Foto</TableHead>
                                <TableHead>Kegiatan & Tanggal</TableHead>
                                <TableHead>Nama Dealer</TableHead>
                                <TableHead>Kabupaten / Kota</TableHead>
                                <TableHead>Alamat & Koordinat</TableHead>
                                <TableHead>Unit Display</TableHead>
                                <TableHead className="text-center">DB / Leads</TableHead>
                                <TableHead className="text-center">Hot Prospek</TableHead>
                                <TableHead className="text-center">Deal</TableHead>
                                <TableHead className="w-28 text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {activities.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={11} className="py-12 text-center">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <div className="rounded-full bg-neutral-100 p-3 dark:bg-neutral-800">
                                                <CalendarDays className="size-6 text-neutral-500 dark:text-neutral-400" />
                                            </div>
                                            <p className="font-medium text-neutral-900 dark:text-neutral-100">
                                                Belum ada data kegiatan BTL
                                            </p>
                                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                                {isFiltered
                                                    ? 'Tidak ditemukan kegiatan BTL yang sesuai dengan filter tersebut.'
                                                    : 'Mulai dengan mencatat kegiatan BTL pertama Anda.'}
                                            </p>
                                            {!isFiltered && can.write && (
                                                <Button variant="outline" size="sm" onClick={handleOpenCreate} className="mt-2">
                                                    <Plus className="mr-1.5 size-3.5" />
                                                    Input BTL
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                activities.data.map((item, index) => {
                                    const rowNumber = (activities.current_page - 1) * activities.per_page + index + 1;

                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center font-medium text-neutral-500 dark:text-neutral-400">
                                                {rowNumber}
                                            </TableCell>
                                            <TableCell>
                                                {item.foto_url ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPreviewImage({
                                                                url: item.foto_url!,
                                                                title: `${item.nama_kegiatan} (${formatDate(item.tanggal_kegiatan)})`,
                                                            })
                                                        }
                                                        className="group relative block size-12 overflow-hidden rounded-lg border bg-neutral-100 dark:bg-neutral-800"
                                                        title="Klik untuk perbesar foto"
                                                    >
                                                        <img
                                                            src={item.foto_url}
                                                            alt={item.nama_kegiatan}
                                                            className="size-full object-cover transition-transform group-hover:scale-105"
                                                        />
                                                    </button>
                                                ) : (
                                                    <div className="flex size-12 items-center justify-center rounded-lg border bg-neutral-50 text-neutral-400 dark:bg-neutral-900">
                                                        <ImageIcon className="size-5" />
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-1">
                                                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                        {item.nama_kegiatan}
                                                    </span>
                                                    <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
                                                        <Calendar className="size-3.5" />
                                                        <span>{formatDate(item.tanggal_kegiatan)}</span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                                        {item.dealer?.nama_dealer || '-'}
                                                    </span>
                                                    {item.dealer?.kode_dealer && (
                                                        <Badge variant="outline" className="w-fit font-mono text-[11px] py-0">
                                                            {item.dealer.kode_dealer}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 whitespace-nowrap">
                                                    {item.kabupaten || '-'}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col max-w-xs gap-1">
                                                    <span className="text-xs text-neutral-700 dark:text-neutral-300 line-clamp-2">
                                                        {item.lokasi || '-'}
                                                    </span>
                                                    {item.latitude != null && item.longitude != null && (
                                                        <div className="flex items-center gap-1.5">
                                                            <Badge
                                                                variant="outline"
                                                                className="font-mono text-[10px] py-0 px-1.5 text-neutral-500"
                                                            >
                                                                {Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}
                                                            </Badge>
                                                            <a
                                                                href={`https://www.google.com/maps?q=${item.latitude},${item.longitude}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-0.5 text-[11px] text-blue-600 hover:underline dark:text-blue-400"
                                                            >
                                                                <ExternalLink className="size-3" />
                                                                Maps
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300">
                                                    <Bike className="size-3.5 text-neutral-400 shrink-0" />
                                                    <span>{item.unit_display}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge className="border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold">
                                                    {formatNumber(item.db_leads)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold">
                                                    {formatNumber(item.hot_prospek)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold">
                                                    {formatNumber(item.deal)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => setDetailActivity(item)}
                                                        className="size-8 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                                                        title="Lihat Detail"
                                                    >
                                                        <Eye className="size-4" />
                                                        <span className="sr-only">Detail</span>
                                                    </Button>

                                                    {can.write && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleOpenEdit(item)}
                                                            className="size-8 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                                                            title="Edit Kegiatan BTL"
                                                        >
                                                            <Pencil className="size-4" />
                                                            <span className="sr-only">Edit</span>
                                                        </Button>
                                                    )}

                                                    {can.delete && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleOpenDelete(item)}
                                                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                                                            title="Hapus Kegiatan BTL"
                                                        >
                                                            <Trash2 className="size-4" />
                                                            <span className="sr-only">Hapus</span>
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    {activities.total > 0 && (
                        <div className="flex flex-col items-center justify-between gap-4 border-t px-6 py-4 sm:flex-row">
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                Menampilkan <span className="font-medium">{activities.from ?? 0}</span> sampai{' '}
                                <span className="font-medium">{activities.to ?? 0}</span> dari{' '}
                                <span className="font-medium">{activities.total}</span> data kegiatan BTL
                            </p>

                            <div className="flex items-center gap-1">
                                {activities.prev_page_url ? (
                                    <Link
                                        href={activities.prev_page_url}
                                        preserveScroll
                                        className="inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800"
                                    >
                                        Sebelumnya
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-8 cursor-not-allowed items-center rounded-md border px-2.5 text-xs font-medium opacity-50 dark:border-neutral-800">
                                        Sebelumnya
                                    </span>
                                )}

                                {activities.next_page_url ? (
                                    <Link
                                        href={activities.next_page_url}
                                        preserveScroll
                                        className="inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800"
                                    >
                                        Berikutnya
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-8 cursor-not-allowed items-center rounded-md border px-2.5 text-xs font-medium opacity-50 dark:border-neutral-800">
                                        Berikutnya
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal Input BTL */}
            <Dialog
                open={isCreateOpen}
                onOpenChange={(open) => {
                    if (!open) stopCamera();
                    setIsCreateOpen(open);
                }}
            >
                <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b">
                        <DialogTitle className="flex items-center gap-2">
                            <ClipboardList className="size-5 text-blue-600 dark:text-blue-400" />
                            Input Kegiatan BTL
                        </DialogTitle>
                        <DialogDescription>
                            Lengkapi data kegiatan BTL. Lokasi akan terisi otomatis apabila foto memiliki metadata GPS.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                        {renderFormFields(
                            'create',
                            createForm,
                            createFotoInput,
                            createCameraInput,
                            createPreview,
                            null,
                            handleCreatePhotoChange,
                            handleClearCreatePhoto,
                            createGpsStatus,
                            setCreateGpsStatus,
                            showCreateMapPicker,
                            setShowCreateMapPicker,
                        )}

                        <DialogFooter className="pt-2 border-t">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={createForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={createForm.processing}>
                                {createForm.processing && <Spinner className="mr-2 size-4" />}
                                Simpan Data BTL
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Edit BTL */}
            <Dialog
                open={isEditOpen}
                onOpenChange={(open) => {
                    if (!open) stopCamera();
                    setIsEditOpen(open);
                }}
            >
                <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b">
                        <DialogTitle className="flex items-center gap-2">
                            <Pencil className="size-5 text-blue-600 dark:text-blue-400" />
                            Edit Kegiatan BTL
                        </DialogTitle>
                        <DialogDescription>
                            Perbarui data kegiatan BTL. Unggah foto baru jika ingin mengganti foto atau membaca ulang GPS.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleEditSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                        {renderFormFields(
                            'edit',
                            editForm,
                            editFotoInput,
                            editCameraInput,
                            editPreview,
                            selectedActivity?.foto_url,
                            handleEditPhotoChange,
                            handleClearEditPhoto,
                            editGpsStatus,
                            setEditGpsStatus,
                            showEditMapPicker,
                            setShowEditMapPicker,
                        )}

                        <DialogFooter className="pt-2 border-t">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={editForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={editForm.processing}>
                                {editForm.processing && <Spinner className="mr-2 size-4" />}
                                Simpan Perubahan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Detail BTL */}
            <Dialog open={Boolean(detailActivity)} onOpenChange={(open) => !open && setDetailActivity(null)}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b">
                        <DialogTitle className="flex items-center gap-2">
                            <Eye className="size-5 text-blue-600 dark:text-blue-400" />
                            Detail Kegiatan BTL
                        </DialogTitle>
                        <DialogDescription>
                            Rincian dokumentasi foto, lokasi, unit display, dan hasil prospek BTL.
                        </DialogDescription>
                    </DialogHeader>

                    {detailActivity && (
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {detailActivity.foto_url && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPreviewImage({
                                            url: detailActivity.foto_url!,
                                            title: detailActivity.nama_kegiatan,
                                        })
                                    }
                                    className="group relative block w-full overflow-hidden rounded-xl border bg-neutral-100 dark:bg-neutral-800"
                                >
                                    <img
                                        src={detailActivity.foto_url}
                                        alt={detailActivity.nama_kegiatan}
                                        className="max-h-64 w-full object-cover transition-transform group-hover:scale-[1.02]"
                                    />
                                    <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs gap-1.5">
                                        <Eye className="size-4" />
                                        Klik untuk memperbesar foto
                                    </div>
                                </button>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="rounded-xl border bg-neutral-50/70 p-3.5 space-y-2 dark:bg-neutral-900/40">
                                    <div className="font-semibold text-neutral-800 dark:text-neutral-200 border-b pb-1.5">
                                        Informasi Kegiatan
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-neutral-500">Nama Kegiatan:</span>
                                        <span className="font-semibold text-right">{detailActivity.nama_kegiatan}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-neutral-500">Tanggal:</span>
                                        <span className="font-medium">{formatDate(detailActivity.tanggal_kegiatan)}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-neutral-500">Dealer:</span>
                                        <span className="font-semibold text-right">
                                            {detailActivity.dealer?.nama_dealer} ({detailActivity.dealer?.kode_dealer})
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-neutral-500">Unit Display:</span>
                                        <span className="font-medium text-right">{detailActivity.unit_display}</span>
                                    </div>
                                </div>

                                <div className="rounded-xl border bg-neutral-50/70 p-3.5 space-y-2 dark:bg-neutral-900/40">
                                    <div className="font-semibold text-neutral-800 dark:text-neutral-200 border-b pb-1.5">
                                        Capaian Prospek & Lokasi
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                                        <div className="rounded-lg border bg-white p-2 dark:bg-neutral-900">
                                            <p className="text-[10px] text-neutral-500">DB / Leads</p>
                                            <p className="text-base font-bold text-indigo-600">{formatNumber(detailActivity.db_leads)}</p>
                                        </div>
                                        <div className="rounded-lg border bg-white p-2 dark:bg-neutral-900">
                                            <p className="text-[10px] text-neutral-500">Hot Prospek</p>
                                            <p className="text-base font-bold text-amber-600">{formatNumber(detailActivity.hot_prospek)}</p>
                                        </div>
                                        <div className="rounded-lg border bg-white p-2 dark:bg-neutral-900">
                                            <p className="text-[10px] text-neutral-500">Deal</p>
                                            <p className="text-base font-bold text-emerald-600">{formatNumber(detailActivity.deal)}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-1.5 pt-1 border-t">
                                        <div className="flex justify-between gap-2">
                                            <span className="text-neutral-500">Alamat:</span>
                                            <span className="font-medium text-neutral-800 dark:text-neutral-200 text-right">
                                                {detailActivity.lokasi}
                                            </span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <span className="text-neutral-500">Kabupaten / Kota:</span>
                                            <span className="font-medium text-neutral-800 dark:text-neutral-200 text-right">
                                                {detailActivity.kabupaten || '-'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <span className="text-neutral-500">Koordinat:</span>
                                            <span className="font-mono text-neutral-700 dark:text-neutral-300 text-right">
                                                {detailActivity.latitude != null && detailActivity.longitude != null
                                                    ? `${Number(detailActivity.latitude).toFixed(6)}, ${Number(detailActivity.longitude).toFixed(6)}`
                                                    : '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {detailActivity.latitude != null && detailActivity.longitude != null && (
                                <LocationPreviewMap
                                    key={`btl-preview-${detailActivity.id}`}
                                    latitude={Number(detailActivity.latitude)}
                                    longitude={Number(detailActivity.longitude)}
                                    popupText={`${detailActivity.nama_kegiatan} - ${detailActivity.dealer?.nama_dealer || ''}`}
                                    showRadius={false}
                                    height="220px"
                                />
                            )}
                        </div>
                    )}

                    <DialogFooter className="px-6 py-4 border-t bg-neutral-50 dark:bg-neutral-900/50">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Tutup
                            </Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Modal Konfirmasi Hapus */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Kegiatan BTL</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus data kegiatan{' '}
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                {selectedActivity?.nama_kegiatan}
                            </span>{' '}
                            ({formatDate(selectedActivity?.tanggal_kegiatan)})?
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4">
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={deleteForm.processing}>
                                Batal
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            disabled={deleteForm.processing}
                        >
                            {deleteForm.processing && <Spinner className="mr-2 size-4" />}
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Lightbox Preview Foto */}
            <Dialog open={Boolean(previewImage)} onOpenChange={(open) => !open && setPreviewImage(null)}>
                <DialogContent className="sm:max-w-3xl p-2 overflow-hidden">
                    <DialogHeader className="px-4 pt-3 pb-2">
                        <DialogTitle className="text-sm">{previewImage?.title}</DialogTitle>
                    </DialogHeader>
                    {previewImage && (
                        <div className="flex items-center justify-center bg-neutral-950 rounded-lg overflow-hidden max-h-[75vh]">
                            <img
                                src={previewImage.url}
                                alt={previewImage.title}
                                className="max-h-[75vh] w-auto object-contain"
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

BtlIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Channel',
            href: dashboard(),
        },
        {
            title: 'Input BTL',
            href: btlRoute.index(),
        },
    ],
};
