import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Building2,
    Calendar,
    CalendarDays,
    Camera,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    ExternalLink,
    Eye,
    FileCheck,
    FileSpreadsheet,
    FileText,
    FileUp,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
    Upload,
    User,
    X,
    XCircle,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import InputError from '@/components/input-error';
import LocationPickerMap from '@/components/location-picker-map';
import LocationPreviewMap from '@/components/location-preview-map';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { MultiSelectFilter, type Option } from '@/components/ui/multi-select-filter';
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
import { Textarea } from '@/components/ui/textarea';
import { dashboard } from '@/routes';
import pameranRoute from '@/routes/pameran';
import type { Dealer, JenisPameran, PaginatedPameran, PameranItem, PameranStatus, UserRole } from '@/types';

interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole | string;
    roles?: string[];
    permissions?: string[];
    dealer_id: number | null;
}

interface PameranIndexProps {
    pamerans: PaginatedPameran;
    mapPamerans?: PameranItem[];
    dealers: Dealer[];
    jenisPameranList: JenisPameran[];
    kabupatenList?: string[];
    kecamatanList?: string[];
    filters: {
        search?: string;
        dealer_id?: string | string[];
        jenis_pameran_id?: string | string[];
        status?: string | string[];
        kabupaten?: string | string[];
        kecamatan?: string | string[];
    };
}

const parseFilterArray = (val?: string | string[]): string[] => {
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === 'string' && val.trim() !== '') return val.split(',').filter(Boolean);
    return [];
};

export default function PameranIndex({
    pamerans,
    mapPamerans = [],
    dealers,
    jenisPameranList,
    kabupatenList = [],
    kecamatanList = [],
    filters,
}: PameranIndexProps) {
    const { auth } = usePage<{ auth: { user: AuthUser } }>().props;
    const currentUser = auth.user;

    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedDealerFilter, setSelectedDealerFilter] = useState<string[]>(
        parseFilterArray(filters.dealer_id),
    );
    const [selectedJenisFilter, setSelectedJenisFilter] = useState<string[]>(
        parseFilterArray(filters.jenis_pameran_id),
    );
    const [selectedStatusFilter, setSelectedStatusFilter] = useState<string[]>(
        parseFilterArray(filters.status),
    );
    const [selectedKabupatenFilter, setSelectedKabupatenFilter] = useState<string[]>(
        parseFilterArray(filters.kabupaten),
    );
    const [selectedKecamatanFilter, setSelectedKecamatanFilter] = useState<string[]>(
        parseFilterArray(filters.kecamatan),
    );

    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isApproveOpen, setIsApproveOpen] = useState(false);
    const [isRejectOpen, setIsRejectOpen] = useState(false);
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [isUploadPersetujuanOpen, setIsUploadPersetujuanOpen] = useState(false);
    const [isUpdateKondisiOpen, setIsUpdateKondisiOpen] = useState(false);
    const [kondisiPreview, setKondisiPreview] = useState<string | null>(null);

    const [selectedPameran, setSelectedPameran] = useState<PameranItem | null>(null);

    // Approve Form
    const approveForm = useForm({
        catatan_approval: '',
    });

    // Persetujuan Form
    const persetujuanForm = useForm<{
        file: File | null;
    }>({
        file: null,
    });

    // Kondisi Form
    const kondisiForm = useForm<{
        foto: File | null;
        catatan_kondisi: string;
    }>({
        foto: null,
        catatan_kondisi: '',
    });

    // Import Form
    const importForm = useForm<{
        file: File | null;
    }>({
        file: null,
    });

    // Edit Form
    const editForm = useForm({
        dealer_id: '' as string | number,
        jenis_pameran_id: '' as string | number,
        mulai_tanggal_sewa: '',
        tanggal_sewa_berakhir: '',
        kabupaten: '',
        kecamatan: '',
        detail_alamat: '',
        kode_pameran_ahm: '',
        latitude: null as number | null,
        longitude: null as number | null,
    });

    // Delete Form
    const deleteForm = useForm({});

    // Reject Form
    const rejectForm = useForm({
        catatan_penolakan: '',
    });

    const selectedEditJenis = jenisPameranList.find(
        (j) => String(j.id) === String(editForm.data.jenis_pameran_id),
    );

    const applyFilters = (
        newSearch?: string,
        newDealer?: string[],
        newJenis?: string[],
        newStatus?: string[],
        newKabupaten?: string[],
        newKecamatan?: string[],
    ) => {
        const search = newSearch !== undefined ? newSearch : searchQuery;
        const dealer = newDealer !== undefined ? newDealer : selectedDealerFilter;
        const jenis = newJenis !== undefined ? newJenis : selectedJenisFilter;
        const status = newStatus !== undefined ? newStatus : selectedStatusFilter;
        const kabupaten = newKabupaten !== undefined ? newKabupaten : selectedKabupatenFilter;
        const kecamatan = newKecamatan !== undefined ? newKecamatan : selectedKecamatanFilter;

        router.get(
            pameranRoute.index.url({
                query: {
                    search: search || undefined,
                    dealer_id: dealer.length > 0 ? dealer.join(',') : undefined,
                    jenis_pameran_id: jenis.length > 0 ? jenis.join(',') : undefined,
                    status: status.length > 0 ? status.join(',') : undefined,
                    kabupaten: kabupaten.length > 0 ? kabupaten.join(',') : undefined,
                    kecamatan: kecamatan.length > 0 ? kecamatan.join(',') : undefined,
                },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters(
            searchQuery,
            selectedDealerFilter,
            selectedJenisFilter,
            selectedStatusFilter,
            selectedKabupatenFilter,
            selectedKecamatanFilter,
        );
    };

    const handleResetFilters = () => {
        setSearchQuery('');
        setSelectedDealerFilter([]);
        setSelectedJenisFilter([]);
        setSelectedStatusFilter([]);
        setSelectedKabupatenFilter([]);
        setSelectedKecamatanFilter([]);
        router.get(
            pameranRoute.index.url(),
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const handleOpenEdit = (pameran: PameranItem) => {
        if (!canEditItem(pameran)) {
            return;
        }
        setSelectedPameran(pameran);
        const formatForInput = (dateStr: string) => {
            if (!dateStr) return '';
            return dateStr.split('T')[0];
        };

        editForm.setData({
            dealer_id: pameran.dealer_id,
            jenis_pameran_id: pameran.jenis_pameran_id,
            mulai_tanggal_sewa: formatForInput(pameran.mulai_tanggal_sewa),
            tanggal_sewa_berakhir: formatForInput(pameran.tanggal_sewa_berakhir),
            kabupaten: pameran.kabupaten || '',
            kecamatan: pameran.kecamatan,
            detail_alamat: pameran.detail_alamat,
            kode_pameran_ahm: pameran.kode_pameran_ahm || '',
            latitude: pameran.latitude ?? null,
            longitude: pameran.longitude ?? null,
        });
        editForm.clearErrors();
        setIsEditOpen(true);
    };

    const handleEditSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedPameran) {
            return;
        }

        editForm.put(pameranRoute.update.url(selectedPameran.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsEditOpen(false);
                setSelectedPameran(null);
            },
        });
    };

    const handleOpenDelete = (pameran: PameranItem) => {
        setSelectedPameran(pameran);
        deleteForm.clearErrors();
        setIsDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!selectedPameran) {
            return;
        }

        deleteForm.delete(pameranRoute.destroy.url(selectedPameran.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleteOpen(false);
                setSelectedPameran(null);
            },
        });
    };

    // Detail handler
    const handleOpenDetail = (pameran: PameranItem) => {
        setSelectedPameran(pameran);
        setIsDetailOpen(true);
    };

    // Approval handlers
    const handleOpenApprove = (pameran: PameranItem) => {
        setSelectedPameran(pameran);
        approveForm.reset();
        approveForm.clearErrors();
        setIsApproveOpen(true);
    };

    const handleConfirmApprove = (e?: FormEvent) => {
        if (e) e.preventDefault();
        if (!selectedPameran) return;

        approveForm.post(pameranRoute.approveSpv.url(selectedPameran.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsApproveOpen(false);
                setIsDetailOpen(false);
                approveForm.reset();
                setSelectedPameran(null);
            },
        });
    };

    // Reject handlers
    const handleOpenReject = (pameran: PameranItem) => {
        setSelectedPameran(pameran);
        rejectForm.reset();
        rejectForm.clearErrors();
        setIsRejectOpen(true);
    };

    const handleConfirmReject = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedPameran) return;

        rejectForm.post(pameranRoute.reject.url(selectedPameran.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsRejectOpen(false);
                rejectForm.reset();
                setSelectedPameran(null);
            },
        });
    };

    // Upload Persetujuan handlers
    const handleOpenUploadPersetujuan = (pameran: PameranItem) => {
        setSelectedPameran(pameran);
        persetujuanForm.reset();
        persetujuanForm.clearErrors();
        setIsUploadPersetujuanOpen(true);
    };

    const handleUploadPersetujuanSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedPameran || !persetujuanForm.data.file) return;

        persetujuanForm.post(`/pameran/${selectedPameran.id}/upload-persetujuan`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUploadPersetujuanOpen(false);
                persetujuanForm.reset();
            },
        });
    };

    // Update Kondisi handlers
    const handleOpenUpdateKondisi = (pameran: PameranItem) => {
        setSelectedPameran(pameran);
        kondisiForm.setData({
            foto: null,
            catatan_kondisi: pameran.catatan_kondisi || '',
        });
        kondisiForm.clearErrors();
        setKondisiPreview(null);
        setIsUpdateKondisiOpen(true);
    };

    const handleUpdateKondisiSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedPameran || !kondisiForm.data.foto) return;

        kondisiForm.post(`/pameran/${selectedPameran.id}/update-kondisi`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUpdateKondisiOpen(false);
                kondisiForm.reset();
                setKondisiPreview(null);
            },
        });
    };

    // Calculate rental status
    const getRentalStatus = (startDateStr: string, endDateStr: string) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const start = new Date(startDateStr);
        start.setHours(0, 0, 0, 0);

        const end = new Date(endDateStr);
        end.setHours(23, 59, 59, 999);

        if (today >= start && today <= end) {
            return (
                <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Aktif / Berjalan
                </Badge>
            );
        }

        if (today < start) {
            return (
                <Badge className="border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                    Akan Datang
                </Badge>
            );
        }

        return (
            <Badge variant="outline" className="text-neutral-500 dark:text-neutral-400">
                Selesai
            </Badge>
        );
    };

    // Approval status badge helper
    const getApprovalStatusBadge = (
        status: PameranStatus,
        rejectionNote?: string | null,
        approvalNote?: string | null,
    ) => {
        switch (status) {
            case 'menunggu_spv':
                return (
                    <Badge className="border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        Menunggu SPV
                    </Badge>
                );
            case 'menunggu_kabag':
                return (
                    <Badge className="border-indigo-200 bg-indigo-100 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                        Menunggu Kabag
                    </Badge>
                );
            case 'disetujui':
                return (
                    <div className="flex flex-col gap-0.5">
                        <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Disetujui
                        </Badge>
                        {approvalNote && (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 line-clamp-1" title={approvalNote}>
                                {approvalNote}
                            </span>
                        )}
                    </div>
                );
            case 'ditolak':
                return (
                    <div className="flex flex-col gap-0.5">
                        <Badge className="border-rose-200 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                            Ditolak
                        </Badge>
                        {rejectionNote && (
                            <span className="text-[10px] text-rose-600 dark:text-rose-400 line-clamp-1" title={rejectionNote}>
                                {rejectionNote}
                            </span>
                        )}
                    </div>
                );
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const isFiltered =
        Boolean(searchQuery) ||
        selectedDealerFilter.length > 0 ||
        selectedJenisFilter.length > 0 ||
        selectedStatusFilter.length > 0 ||
        selectedKabupatenFilter.length > 0 ||
        selectedKecamatanFilter.length > 0;

    const statusOptions: Option[] = [
        { label: 'Menunggu SPV', value: 'menunggu_spv' },
        { label: 'Disetujui', value: 'disetujui' },
        { label: 'Ditolak', value: 'ditolak' },
    ];

    const dealerOptions: Option[] = dealers.map((d) => ({
        label: d.nama_dealer,
        value: String(d.id),
    }));

    const jenisOptions: Option[] = jenisPameranList.map((j) => ({
        label: j.jenis_pameran,
        value: String(j.id),
    }));

    const kabupatenOptions: Option[] = kabupatenList.map((kab) => ({
        label: kab,
        value: kab,
    }));

    const kecamatanOptions: Option[] = kecamatanList.map((kec) => ({
        label: kec,
        value: kec,
    }));

    const canApproveSpv =
        currentUser.role === 'spv' ||
        currentUser.role === 'superadmin' ||
        currentUser.roles?.includes('superadmin') ||
        currentUser.roles?.includes('spv') ||
        currentUser.permissions?.includes('pcd.channel.approval_spv') ||
        currentUser.permissions?.includes('pcd.channel_approval_spv') ||
        currentUser.permissions?.includes('*') ||
        currentUser.permissions?.some((p) => p.startsWith('pcd.channel.approval'));

    const canReject = canApproveSpv;

    const canExport =
        currentUser.role === 'superadmin' ||
        currentUser.roles?.includes('superadmin') ||
        currentUser.permissions?.includes('pcd.channel.export') ||
        currentUser.permissions?.includes('*');

    const canImport =
        currentUser.role === 'superadmin' ||
        currentUser.roles?.includes('superadmin') ||
        currentUser.permissions?.includes('pcd.channel.import') ||
        currentUser.permissions?.includes('*');

    const isDealer =
        currentUser.role === 'dealer' ||
        (currentUser.roles?.includes('dealer') &&
            !currentUser.roles?.includes('superadmin') &&
            !currentUser.roles?.includes('spv'));

    const canEditItem = (item: PameranItem) => {
        if (isDealer && (item.status === 'disetujui' || !!item.spv_approved_at)) {
            return false;
        }
        return true;
    };

    const canDeleteItem = (item: PameranItem) => {
        if (isDealer && (item.status === 'disetujui' || !!item.spv_approved_at)) {
            return false;
        }
        return true;
    };

    const handleOpenImport = () => {
        importForm.reset();
        importForm.clearErrors();
        setIsImportOpen(true);
    };

    const handleImportSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!importForm.data.file) return;

        importForm.post('/pameran/import', {
            onSuccess: () => {
                setIsImportOpen(false);
                importForm.reset();
            },
        });
    };

    const buildExportUrl = () => {
        const params = new URLSearchParams();
        if (searchQuery) params.append('search', searchQuery);
        if (selectedDealerFilter.length) params.append('dealer_id', selectedDealerFilter.join(','));
        if (selectedJenisFilter.length) params.append('jenis_pameran_id', selectedJenisFilter.join(','));
        if (selectedStatusFilter.length) params.append('status', selectedStatusFilter.join(','));
        if (selectedKabupatenFilter.length) params.append('kabupaten', selectedKabupatenFilter.join(','));
        if (selectedKecamatanFilter.length) params.append('kecamatan', selectedKecamatanFilter.join(','));
        const qs = params.toString();
        return `/pameran/export${qs ? `?${qs}` : ''}`;
    };

    return (
        <>
            <Head title="Channel" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                            Menu Channel
                        </h1>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            Kelola jadwal channel, alur persetujuan SPV & Kabag, dan penerbitan Kode Channel MD.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        {canExport && (
                            <Button variant="outline" asChild className="gap-2">
                                <a href={buildExportUrl()} target="_blank" rel="noreferrer">
                                    <Download className="size-4" />
                                    Export Excel
                                </a>
                            </Button>
                        )}

                        {canImport && (
                            <Button variant="outline" onClick={handleOpenImport} className="gap-2">
                                <Upload className="size-4" />
                                Import Excel
                            </Button>
                        )}

                        <Button asChild className="gap-2">
                            <Link href={pameranRoute.create()}>
                                <Plus className="size-4" />
                                Tambah Channel
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <form onSubmit={handleSearchSubmit} className="relative flex w-full max-w-sm items-center">
                        <Search className="text-muted-foreground absolute left-3 size-4 pointer-events-none" />
                        <Input
                            type="text"
                            placeholder="Cari dealer, channel, kecamatan, kabupaten..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-9"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchQuery('');
                                    applyFilters(
                                        '',
                                        selectedDealerFilter,
                                        selectedJenisFilter,
                                        selectedStatusFilter,
                                        selectedKabupatenFilter,
                                        selectedKecamatanFilter,
                                    );
                                }}
                                className="text-muted-foreground hover:text-foreground absolute right-3"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Status Filter */}
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">Status:</span>
                            <MultiSelectFilter
                                label="Status"
                                placeholder="Semua Status"
                                options={statusOptions}
                                selectedValues={selectedStatusFilter}
                                onChange={(nextVals) => {
                                    setSelectedStatusFilter(nextVals);
                                    applyFilters(
                                        searchQuery,
                                        selectedDealerFilter,
                                        selectedJenisFilter,
                                        nextVals,
                                        selectedKabupatenFilter,
                                        selectedKecamatanFilter,
                                    );
                                }}
                                className="w-[150px]"
                            />
                        </div>

                        {/* Dealer Filter (only show if not a restricted dealer user) */}
                        {currentUser.role !== 'dealer' && (
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-neutral-500 dark:text-neutral-400">Dealer:</span>
                                <MultiSelectFilter
                                    label="Dealer"
                                    placeholder="Semua Dealer"
                                    options={dealerOptions}
                                    selectedValues={selectedDealerFilter}
                                    onChange={(nextVals) => {
                                        setSelectedDealerFilter(nextVals);
                                        applyFilters(
                                            searchQuery,
                                            nextVals,
                                            selectedJenisFilter,
                                            selectedStatusFilter,
                                            selectedKabupatenFilter,
                                            selectedKecamatanFilter,
                                        );
                                    }}
                                    className="w-[170px]"
                                    showSearch={dealerOptions.length > 5}
                                />
                            </div>
                        )}

                        {/* Jenis Channel Filter */}
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">Channel:</span>
                            <MultiSelectFilter
                                label="Channel"
                                placeholder="Semua Channel"
                                options={jenisOptions}
                                selectedValues={selectedJenisFilter}
                                onChange={(nextVals) => {
                                    setSelectedJenisFilter(nextVals);
                                    applyFilters(
                                        searchQuery,
                                        selectedDealerFilter,
                                        nextVals,
                                        selectedStatusFilter,
                                        selectedKabupatenFilter,
                                        selectedKecamatanFilter,
                                    );
                                }}
                                className="w-[160px]"
                            />
                        </div>

                        {/* Kabupaten Filter */}
                        {kabupatenOptions.length > 0 && (
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-neutral-500 dark:text-neutral-400">Kabupaten:</span>
                                <MultiSelectFilter
                                    label="Kabupaten"
                                    placeholder="Semua Kabupaten"
                                    options={kabupatenOptions}
                                    selectedValues={selectedKabupatenFilter}
                                    onChange={(nextVals) => {
                                        setSelectedKabupatenFilter(nextVals);
                                        applyFilters(
                                            searchQuery,
                                            selectedDealerFilter,
                                            selectedJenisFilter,
                                            selectedStatusFilter,
                                            nextVals,
                                            selectedKecamatanFilter,
                                        );
                                    }}
                                    className="w-[170px]"
                                    showSearch={kabupatenOptions.length > 5}
                                />
                            </div>
                        )}

                        {/* Kecamatan Filter */}
                        {kecamatanOptions.length > 0 && (
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-neutral-500 dark:text-neutral-400">Kecamatan:</span>
                                <MultiSelectFilter
                                    label="Kecamatan"
                                    placeholder="Semua Kecamatan"
                                    options={kecamatanOptions}
                                    selectedValues={selectedKecamatanFilter}
                                    onChange={(nextVals) => {
                                        setSelectedKecamatanFilter(nextVals);
                                        applyFilters(
                                            searchQuery,
                                            selectedDealerFilter,
                                            selectedJenisFilter,
                                            selectedStatusFilter,
                                            selectedKabupatenFilter,
                                            nextVals,
                                        );
                                    }}
                                    className="w-[170px]"
                                    showSearch={kecamatanOptions.length > 5}
                                />
                            </div>
                        )}

                        {isFiltered && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleResetFilters}
                                className="h-9 px-2.5 text-xs text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                            >
                                Reset
                            </Button>
                        )}
                    </div>
                </div>

                {/* Table Data View */}
                <Card className="overflow-hidden py-0 shadow-xs border-sidebar-border/70 dark:border-sidebar-border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12 text-center">No</TableHead>
                                <TableHead className="w-56 text-center">Approval</TableHead>
                                <TableHead className="w-36">Status</TableHead>
                                <TableHead>Kode Channel</TableHead>
                                <TableHead>Nama Dealer</TableHead>
                                <TableHead>Nama Jenis Channel</TableHead>
                                <TableHead>Periode Sewa</TableHead>
                                <TableHead>Kabupaten / Kota</TableHead>
                                <TableHead>Kecamatan</TableHead>
                                <TableHead>Detail Alamat & Peta</TableHead>
                                <TableHead className="whitespace-nowrap">Tanggal Dibuat</TableHead>
                                <TableHead className="whitespace-nowrap text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pamerans.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={12} className="py-12 text-center">
                                        <div className="flex flex-col items-center justify-center gap-2">
                                            <div className="rounded-full bg-neutral-100 p-3 dark:bg-neutral-800">
                                                <CalendarDays className="size-6 text-neutral-500 dark:text-neutral-400" />
                                            </div>
                                            <p className="font-medium text-neutral-900 dark:text-neutral-100">
                                                 Belum ada data channel
                                            </p>
                                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                                {isFiltered
                                                    ? 'Tidak ditemukan data dengan filter pencarian tersebut.'
                                                    : 'Mulai dengan menambahkan jadwal channel pertama.'}
                                            </p>
                                            {!isFiltered && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                    className="mt-2"
                                                >
                                                    <Link href={pameranRoute.create()}>
                                                        <Plus className="mr-1.5 size-3.5" />
                                                        Tambah Channel
                                                    </Link>
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                pamerans.data.map((item, index) => {
                                    const rowNumber =
                                        ((pamerans.current_page - 1) * pamerans.per_page) +
                                        index +
                                        1;

                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell className="text-center font-medium text-neutral-500 dark:text-neutral-400">
                                                {rowNumber}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                {canApproveSpv && (item.status === 'menunggu_spv' || item.status === 'menunggu_kabag') ? (
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleOpenDetail(item)}
                                                            className="h-8 gap-1 border-blue-300 text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-950/40 text-xs shrink-0"
                                                            title="Lihat Detail Lengkap Channel"
                                                        >
                                                            <Eye className="size-3.5" />
                                                            Lihat Detail
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleOpenApprove(item)}
                                                            className="h-8 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-950/40 text-xs shrink-0"
                                                            title="Approve SPV & Terbitkan Kode MD"
                                                        >
                                                            <Check className="size-3.5" />
                                                            Approve SPV
                                                        </Button>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleOpenReject(item)}
                                                            className="h-8 gap-1 border-rose-300 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-700 dark:text-rose-300 dark:hover:bg-rose-950/40 text-xs shrink-0"
                                                            title="Tolak Channel"
                                                        >
                                                            <XCircle className="size-3.5" />
                                                            Tolak
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-center">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleOpenDetail(item)}
                                                            className="h-8 gap-1 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                                                            title="Lihat Detail Channel"
                                                        >
                                                            <Eye className="size-3.5" />
                                                            Lihat Detail
                                                        </Button>
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {getApprovalStatusBadge(item.status, item.catatan_penolakan, item.catatan_approval)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">MD:</span>
                                                        {item.kode_pameran_md ? (
                                                            <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                                {item.kode_pameran_md}
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] italic text-amber-600 dark:text-amber-400 font-medium">
                                                                Menunggu Approval
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">AHM:</span>
                                                        {item.kode_pameran_ahm ? (
                                                            <span className="font-mono text-xs text-neutral-700 dark:text-neutral-300">
                                                                {item.kode_pameran_ahm}
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs italic text-neutral-400">
                                                                -
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                        {item.dealer?.nama_dealer || '-'}
                                                    </span>
                                                    <Badge variant="outline" className="w-fit font-mono text-[11px] py-0">
                                                        {item.dealer?.kode_dealer}
                                                    </Badge>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {item.jenis_pameran?.icon_map_url ? (
                                                        <div className="flex size-7 items-center justify-center rounded border bg-neutral-50 p-0.5 dark:bg-neutral-900 shrink-0">
                                                            <img
                                                                src={item.jenis_pameran.icon_map_url}
                                                                alt={item.jenis_pameran.jenis_pameran}
                                                                className="size-5 object-contain"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <MapPin className="size-4 text-neutral-400 shrink-0" />
                                                    )}
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                                            {item.jenis_pameran?.jenis_pameran || '-'}
                                                        </span>
                                                        <span className="font-mono text-xs text-neutral-400">
                                                            {item.jenis_pameran?.kode_pameran}
                                                        </span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-1.5">
                                                    <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 font-medium">
                                                        <Calendar className="size-3.5 text-neutral-400 shrink-0" />
                                                        <span>
                                                            {formatDate(item.mulai_tanggal_sewa)} s/d{' '}
                                                            {formatDate(item.tanggal_sewa_berakhir)}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        {getRentalStatus(
                                                            item.mulai_tanggal_sewa,
                                                            item.tanggal_sewa_berakhir,
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                    {item.kabupaten || '-'}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                                    {item.kecamatan || '-'}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col max-w-xs gap-1">
                                                    <span className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">
                                                        {item.detail_alamat || '-'}
                                                    </span>
                                                    {item.latitude != null && item.longitude != null ? (
                                                        <div className="flex items-center gap-1.5 mt-0.5">
                                                            <Badge variant="outline" className="font-mono text-[10px] py-0 px-1.5 text-neutral-600 dark:text-neutral-300">
                                                                {Number(item.latitude).toFixed(6)}, {Number(item.longitude).toFixed(6)}
                                                            </Badge>
                                                            <a
                                                                href={`https://www.google.com/maps?q=${item.latitude},${item.longitude}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-[11px] text-blue-600 hover:underline dark:text-blue-400 inline-flex items-center gap-0.5"
                                                                title="Buka di Google Maps"
                                                            >
                                                                <ExternalLink className="size-3" />
                                                                Maps
                                                            </a>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[10px] italic text-neutral-400">
                                                            Koordinat belum diset
                                                        </span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-xs text-neutral-600 dark:text-neutral-400">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                                        {formatDate(item.created_at)}
                                                    </span>
                                                    {item.created_at && (
                                                        <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                                                            {new Date(item.created_at).toLocaleTimeString('id-ID', {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}{' '}
                                                            WITA
                                                        </span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {/* Tombol Upload Persetujuan & Update Kondisi (Khusus status disetujui) */}
                                                    {item.status === 'disetujui' && (
                                                        <>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleOpenUploadPersetujuan(item)}
                                                                className={`h-8 gap-1.5 text-xs font-medium shrink-0 ${
                                                                    item.file_persetujuan
                                                                        ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-950/40'
                                                                        : 'border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-950/40'
                                                                }`}
                                                                title={item.file_persetujuan ? `File Persetujuan: ${item.file_persetujuan_nama || 'Sudah diunggah'}` : 'Upload File Persetujuan (Maks. 2MB, PDF/PPT/Excel)'}
                                                            >
                                                                <FileUp className="size-3.5" />
                                                                <span>Upload Persetujuan</span>
                                                            </Button>

                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleOpenUpdateKondisi(item)}
                                                                className={`h-8 gap-1.5 text-xs font-medium shrink-0 ${
                                                                    item.foto_kondisi
                                                                        ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-950/40'
                                                                        : 'border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950/40'
                                                                }`}
                                                                title={item.foto_kondisi ? 'Update Foto Kondisi (Foto terkini sudah ada)' : 'Update Foto Kondisi Terupdate'}
                                                            >
                                                                <Camera className="size-3.5" />
                                                                <span>Update Kondisi</span>
                                                            </Button>
                                                        </>
                                                    )}

                                                    {/* Detail Button */}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleOpenDetail(item)}
                                                        className="size-8 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                                                        title="Lihat Detail Channel"
                                                    >
                                                        <Eye className="size-4" />
                                                        <span className="sr-only">Detail</span>
                                                    </Button>

                                                    {/* Edit Button */}
                                                    {canEditItem(item) && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleOpenEdit(item)}
                                                            className="size-8 text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                                                            title="Edit Channel"
                                                        >
                                                            <Pencil className="size-4" />
                                                            <span className="sr-only">Edit</span>
                                                        </Button>
                                                    )}

                                                    {/* Delete Button */}
                                                    {canDeleteItem(item) && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleOpenDelete(item)}
                                                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                                                            title="Hapus Channel"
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
                    {pamerans.total > 0 && (
                        <div className="flex flex-col items-center justify-between gap-4 border-t px-6 py-4 sm:flex-row">
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                Menampilkan <span className="font-medium">{pamerans.from ?? 0}</span> sampai{' '}
                                <span className="font-medium">{pamerans.to ?? 0}</span> dari{' '}
                                <span className="font-medium">{pamerans.total}</span> data channel
                            </p>

                            <div className="flex items-center gap-1">
                                {pamerans.prev_page_url ? (
                                    <Link
                                        href={pamerans.prev_page_url}
                                        preserveScroll
                                        className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
                                    >
                                        <ChevronLeft className="size-3.5" />
                                        Sebelumnya
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md border px-2.5 text-xs font-medium opacity-50 dark:border-neutral-800">
                                        <ChevronLeft className="size-3.5" />
                                        Sebelumnya
                                    </span>
                                )}

                                {pamerans.next_page_url ? (
                                    <Link
                                        href={pamerans.next_page_url}
                                        preserveScroll
                                        className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
                                    >
                                        Berikutnya
                                        <ChevronRight className="size-3.5" />
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md border px-2.5 text-xs font-medium opacity-50 dark:border-neutral-800">
                                        Berikutnya
                                        <ChevronRight className="size-3.5" />
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* Dialog Edit Pameran */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent className="sm:max-w-xl md:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <form onSubmit={handleEditSubmit} className="flex flex-col flex-1 overflow-hidden">
                        <DialogHeader className="px-6 pt-6 pb-4 border-b">
                            <DialogTitle>Edit Channel</DialogTitle>
                            <DialogDescription>
                                Perbarui informasi dealer, jenis channel, tanggal sewa, atau lokasi channel.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit_kode_pameran_md">Kode Channel MD</Label>
                                <Input
                                    id="edit_kode_pameran_md"
                                    value={
                                        selectedPameran?.kode_pameran_md ||
                                        'Belum terbit (Menunggu persetujuan Kabag)'
                                    }
                                    disabled
                                    className="bg-neutral-100 font-mono text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400 cursor-not-allowed"
                                />
                                <p className="text-[11px] text-neutral-400">
                                    Kode channel MD diterbitkan secara otomatis setelah disetujui Kabag.
                                </p>
                            </div>

                            {currentUser.role !== 'dealer' && (
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="edit_kode_pameran_ahm">Kode Channel AHM</Label>
                                        <span className="text-xs text-neutral-400 dark:text-neutral-500">Opsional (Manual Admin)</span>
                                    </div>
                                    <Input
                                        id="edit_kode_pameran_ahm"
                                        placeholder="Contoh: AHM-EXH-2026-001"
                                        value={editForm.data.kode_pameran_ahm}
                                        onChange={(e) => editForm.setData('kode_pameran_ahm', e.target.value)}
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.kode_pameran_ahm} />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="edit_dealer_id">Nama Dealer</Label>
                                <Select
                                    value={editForm.data.dealer_id ? String(editForm.data.dealer_id) : undefined}
                                    onValueChange={(val) => editForm.setData('dealer_id', val)}
                                    disabled={editForm.processing || (currentUser.role === 'dealer' && !!currentUser.dealer_id)}
                                >
                                    <SelectTrigger id="edit_dealer_id" className="w-full">
                                        <SelectValue placeholder="-- Pilih Dealer --" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {dealers.map((d) => (
                                            <SelectItem key={d.id} value={String(d.id)}>
                                                [{d.kode_dealer}] {d.nama_dealer}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={editForm.errors.dealer_id} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="edit_jenis_pameran_id">Nama Jenis Channel</Label>
                                <Select
                                    value={editForm.data.jenis_pameran_id ? String(editForm.data.jenis_pameran_id) : undefined}
                                    onValueChange={(val) => editForm.setData('jenis_pameran_id', val)}
                                    disabled={editForm.processing}
                                >
                                    <SelectTrigger id="edit_jenis_pameran_id" className="w-full">
                                        <SelectValue placeholder="-- Pilih Jenis Channel --" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {jenisPameranList.map((j) => (
                                            <SelectItem key={j.id} value={String(j.id)}>
                                                [{j.kode_pameran}] {j.jenis_pameran}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={editForm.errors.jenis_pameran_id} />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="edit_mulai_tanggal_sewa">Mulai Tanggal Sewa</Label>
                                    <Input
                                        id="edit_mulai_tanggal_sewa"
                                        type="date"
                                        value={editForm.data.mulai_tanggal_sewa}
                                        onChange={(e) => editForm.setData('mulai_tanggal_sewa', e.target.value)}
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.mulai_tanggal_sewa} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="edit_tanggal_sewa_berakhir">Tanggal Sewa Berakhir</Label>
                                    <Input
                                        id="edit_tanggal_sewa_berakhir"
                                        type="date"
                                        value={editForm.data.tanggal_sewa_berakhir}
                                        onChange={(e) => editForm.setData('tanggal_sewa_berakhir', e.target.value)}
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.tanggal_sewa_berakhir} />
                                </div>
                            </div>

                            {/* Peta Interaktif untuk Pilih Titik Lokasi */}
                            <div className="space-y-1.5">
                                <Label>Peta & Titik Lokasi Channel</Label>
                                <LocationPickerMap
                                    key={selectedPameran?.id ?? 'edit-map'}
                                    initialLat={editForm.data.latitude}
                                    initialLng={editForm.data.longitude}
                                    customIconUrl={selectedEditJenis?.icon_map_url || null}
                                    existingChannels={mapPamerans.filter((p) => p.id !== selectedPameran?.id)}
                                    channelId={selectedPameran?.id}
                                    isDealer={currentUser.role === 'dealer'}
                                    radiusKm={selectedEditJenis?.radius_km ? Number(selectedEditJenis.radius_km) : 2}
                                    onLocationSelect={(res) => {
                                        editForm.setData((prev) => ({
                                            ...prev,
                                            kabupaten: res.kabupaten || prev.kabupaten,
                                            kecamatan: res.kecamatan || prev.kecamatan,
                                            detail_alamat: res.detailAlamat || prev.detail_alamat,
                                            latitude: res.latitude,
                                            longitude: res.longitude,
                                        }));
                                    }}
                                    height="240px"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="edit_kabupaten">Kabupaten / Kota</Label>
                                    <Input
                                        id="edit_kabupaten"
                                        placeholder="Contoh: Kota Mataram / Lombok Barat"
                                        value={editForm.data.kabupaten}
                                        onChange={(e) => editForm.setData('kabupaten', e.target.value)}
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.kabupaten} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="edit_kecamatan">Kecamatan</Label>
                                    <Input
                                        id="edit_kecamatan"
                                        placeholder="Contoh: Mataram / Cakranegara"
                                        value={editForm.data.kecamatan}
                                        onChange={(e) => editForm.setData('kecamatan', e.target.value)}
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.kecamatan} />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="edit_detail_alamat">Detail Alamat</Label>
                                <Textarea
                                    id="edit_detail_alamat"
                                    rows={3}
                                    value={editForm.data.detail_alamat}
                                    onChange={(e) => editForm.setData('detail_alamat', e.target.value)}
                                    disabled={editForm.processing}
                                />
                                <InputError message={editForm.errors.detail_alamat} />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="edit_latitude">Latitude</Label>
                                        <span className="text-[11px] text-neutral-400">Otomatis / Manual</span>
                                    </div>
                                    <Input
                                        id="edit_latitude"
                                        type="number"
                                        step="any"
                                        placeholder="Contoh: -8.5833807"
                                        value={editForm.data.latitude ?? ''}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'latitude',
                                                e.target.value === '' ? null : parseFloat(e.target.value)
                                            )
                                        }
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.latitude} />
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="edit_longitude">Longitude</Label>
                                        <span className="text-[11px] text-neutral-400">Otomatis / Manual</span>
                                    </div>
                                    <Input
                                        id="edit_longitude"
                                        type="number"
                                        step="any"
                                        placeholder="Contoh: 116.1167899"
                                        value={editForm.data.longitude ?? ''}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'longitude',
                                                e.target.value === '' ? null : parseFloat(e.target.value)
                                            )
                                        }
                                        disabled={editForm.processing}
                                    />
                                    <InputError message={editForm.errors.longitude} />
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="px-6 py-4 border-t bg-neutral-50 dark:bg-neutral-900/50">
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

            {/* Dialog Lihat Detail Channel */}
            <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b">
                        <div className="flex items-center justify-between gap-2 pr-6">
                            <DialogTitle className="flex items-center gap-2 text-lg">
                                <Eye className="size-5 text-blue-600 dark:text-blue-400" />
                                Detail Channel Pameran
                            </DialogTitle>
                            {selectedPameran && getApprovalStatusBadge(selectedPameran.status, selectedPameran.catatan_penolakan, selectedPameran.catatan_approval)}
                        </div>
                        <DialogDescription>
                            Informasi detail jadwal sewa, jenis channel, spesifikasi lokasi, dan status persetujuan.
                        </DialogDescription>
                    </DialogHeader>

                    {selectedPameran && (
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {/* Header Overview Card */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* Card 1: Identitas & Dealer */}
                                <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 space-y-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900/50">
                                    <div className="flex items-center gap-1.5 font-semibold text-neutral-800 dark:text-neutral-200 border-b pb-1.5 dark:border-neutral-800">
                                        <Building2 className="size-4 text-neutral-500" />
                                        Informasi Dealer & Channel
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Nama Dealer:</span>
                                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-right">
                                            {selectedPameran.dealer?.nama_dealer || '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Kode Dealer:</span>
                                        <Badge variant="outline" className="font-mono text-[11px] py-0">
                                            {selectedPameran.dealer?.kode_dealer || '-'}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Jenis Channel:</span>
                                        <div className="flex items-center gap-1.5">
                                            {selectedPameran.jenis_pameran?.icon_map_url && (
                                                <img
                                                    src={selectedPameran.jenis_pameran.icon_map_url}
                                                    alt={selectedPameran.jenis_pameran.jenis_pameran}
                                                    className="size-4 object-contain"
                                                />
                                            )}
                                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                                {selectedPameran.jenis_pameran?.jenis_pameran || '-'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Kode Jenis / Radius:</span>
                                        <span className="text-neutral-700 dark:text-neutral-300">
                                            {selectedPameran.jenis_pameran?.kode_pameran || '-'} ({selectedPameran.jenis_pameran?.radius_km ? `${selectedPameran.jenis_pameran.radius_km} km` : 'Tanpa radius'})
                                        </span>
                                    </div>
                                </div>

                                {/* Card 2: Periode & Kode Channel */}
                                <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 space-y-2.5 text-xs dark:border-neutral-800 dark:bg-neutral-900/50">
                                    <div className="flex items-center gap-1.5 font-semibold text-neutral-800 dark:text-neutral-200 border-b pb-1.5 dark:border-neutral-800">
                                        <Calendar className="size-4 text-neutral-500" />
                                        Periode & Kode Channel
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Kode Channel MD:</span>
                                        {selectedPameran.kode_pameran_md ? (
                                            <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                                {selectedPameran.kode_pameran_md}
                                            </span>
                                        ) : (
                                            <span className="text-[11px] italic text-amber-600 dark:text-amber-400">
                                                Menunggu Approval
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Kode Channel AHM:</span>
                                        <span className="font-mono text-neutral-700 dark:text-neutral-300">
                                            {selectedPameran.kode_pameran_ahm || '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Periode Sewa:</span>
                                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                                            {formatDate(selectedPameran.mulai_tanggal_sewa)} s/d {formatDate(selectedPameran.tanggal_sewa_berakhir)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-neutral-500">Status Sewa:</span>
                                        <div>
                                            {getRentalStatus(selectedPameran.mulai_tanggal_sewa, selectedPameran.tanggal_sewa_berakhir)}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Lokasi & Alamat */}
                            <div className="rounded-xl border border-neutral-200 bg-white p-3.5 text-xs space-y-2 dark:border-neutral-800 dark:bg-neutral-900">
                                <div className="flex items-center justify-between border-b pb-1.5 dark:border-neutral-800">
                                    <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                                        <MapPin className="size-4 text-red-500" />
                                        Wilayah & Lokasi Pameran
                                    </span>
                                    {selectedPameran.latitude != null && selectedPameran.longitude != null && (
                                        <a
                                            href={`https://www.google.com/maps?q=${selectedPameran.latitude},${selectedPameran.longitude}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-[11px] text-blue-600 hover:underline dark:text-blue-400 inline-flex items-center gap-1"
                                        >
                                            <ExternalLink className="size-3" />
                                            Buka di Google Maps
                                        </a>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    <div>
                                        <span className="text-neutral-500">Kabupaten / Kota: </span>
                                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                            {selectedPameran.kabupaten || '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-neutral-500">Kecamatan: </span>
                                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                            {selectedPameran.kecamatan || '-'}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <span className="text-neutral-500">Detail Alamat: </span>
                                    <span className="text-neutral-800 dark:text-neutral-200">
                                        {selectedPameran.detail_alamat || '-'}
                                    </span>
                                </div>

                                {selectedPameran.latitude != null && selectedPameran.longitude != null && (
                                    <div className="pt-1">
                                        <Badge variant="outline" className="font-mono text-[10px] py-0 px-2 text-neutral-600 dark:text-neutral-300">
                                            Koordinat: {Number(selectedPameran.latitude).toFixed(6)}, {Number(selectedPameran.longitude).toFixed(6)}
                                        </Badge>
                                    </div>
                                )}
                            </div>

                            {/* Map Preview */}
                            <div className="space-y-1.5">
                                <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1">
                                    <MapPin className="size-3.5 text-neutral-500" />
                                    Peta Lokasi Channel
                                </div>
                                {selectedPameran.latitude != null && selectedPameran.longitude != null ? (
                                    <LocationPreviewMap
                                        key={`detail-preview-${selectedPameran.id}`}
                                        latitude={Number(selectedPameran.latitude)}
                                        longitude={Number(selectedPameran.longitude)}
                                        customIconUrl={selectedPameran.jenis_pameran?.icon_map_url || null}
                                        popupText={`${selectedPameran.dealer?.nama_dealer || ''} - ${selectedPameran.kecamatan}`}
                                        otherChannels={mapPamerans}
                                        currentChannelId={selectedPameran.id}
                                        isDealer={currentUser.role === 'dealer'}
                                        currentPameran={selectedPameran}
                                        height="240px"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center rounded-lg border border-dashed border-neutral-300 p-6 text-xs text-neutral-400 dark:border-neutral-700">
                                        <MapPin className="mr-1.5 size-4 text-neutral-400" />
                                        Titik koordinat peta belum ditentukan untuk channel ini.
                                    </div>
                                )}
                            </div>

                            {/* Catatan Penolakan / Catatan Approval Banner */}
                            {selectedPameran.status === 'ditolak' && selectedPameran.catatan_penolakan && (
                                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs space-y-1 dark:border-rose-900/60 dark:bg-rose-950/40">
                                    <div className="font-semibold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                                        <XCircle className="size-4 text-rose-600 dark:text-rose-400" />
                                        Alasan Penolakan:
                                    </div>
                                    <p className="text-rose-700 dark:text-rose-300 pl-5 whitespace-pre-line">
                                        {selectedPameran.catatan_penolakan}
                                    </p>
                                </div>
                            )}

                            {selectedPameran.catatan_approval && (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs space-y-1 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                                    <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                        <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                                        Catatan Persetujuan (Approval):
                                    </div>
                                    <p className="text-emerald-700 dark:text-emerald-300 pl-5 whitespace-pre-line">
                                        {selectedPameran.catatan_approval}
                                    </p>
                                </div>
                            )}

                            {/* Info Pengajuan & Approval */}
                            <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-3 text-xs space-y-1 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-400">
                                <div className="flex justify-between items-center">
                                    <span>Diajukan Oleh:</span>
                                    <span className="font-medium text-neutral-800 dark:text-neutral-200">
                                        {selectedPameran.creator?.name || 'User'} ({formatDate(selectedPameran.created_at)})
                                    </span>
                                </div>
                                {selectedPameran.spv_approved_at && (
                                    <div className="flex justify-between items-center">
                                        <span>Disetujui SPV Oleh:</span>
                                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                            {selectedPameran.spv_approver?.name || 'SPV'} ({formatDate(selectedPameran.spv_approved_at)})
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Dokumen Persetujuan & Foto Kondisi Terupdate (Khusus status disetujui) */}
                            {selectedPameran.status === 'disetujui' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                    {/* Dokumen Persetujuan */}
                                    <div className="rounded-xl border border-neutral-200 bg-white p-3.5 text-xs space-y-2.5 dark:border-neutral-800 dark:bg-neutral-900">
                                        <div className="flex items-center justify-between border-b pb-1.5 dark:border-neutral-800">
                                            <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                                                <FileCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                                                Dokumen Persetujuan
                                            </span>
                                            {selectedPameran.file_persetujuan ? (
                                                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                    Sudah Diunggah
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-amber-600 border-amber-300 dark:text-amber-400">
                                                    Belum Diunggah
                                                </Badge>
                                            )}
                                        </div>

                                        {selectedPameran.file_persetujuan_url ? (
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2 p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border text-xs">
                                                    <FileText className="size-5 text-blue-600 shrink-0" />
                                                    <span className="truncate font-medium flex-1 text-neutral-800 dark:text-neutral-200" title={selectedPameran.file_persetujuan_nama || 'File Persetujuan'}>
                                                        {selectedPameran.file_persetujuan_nama || 'Dokumen Persetujuan'}
                                                    </span>
                                                    <a
                                                        href={selectedPameran.file_persetujuan_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        download
                                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 shrink-0"
                                                    >
                                                        <Download className="size-3.5" />
                                                        Unduh
                                                    </a>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full text-xs gap-1.5"
                                                    onClick={() => {
                                                        setIsDetailOpen(false);
                                                        handleOpenUploadPersetujuan(selectedPameran);
                                                    }}
                                                >
                                                    <FileUp className="size-3.5" />
                                                    Ganti File Persetujuan
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <p className="text-neutral-500 italic">
                                                    Belum ada file surat/dokumen persetujuan yang diunggah.
                                                </p>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full text-xs gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300"
                                                    onClick={() => {
                                                        setIsDetailOpen(false);
                                                        handleOpenUploadPersetujuan(selectedPameran);
                                                    }}
                                                >
                                                    <FileUp className="size-3.5" />
                                                    Upload File Persetujuan
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Foto Kondisi Terupdate */}
                                    <div className="rounded-xl border border-neutral-200 bg-white p-3.5 text-xs space-y-2.5 dark:border-neutral-800 dark:bg-neutral-900">
                                        <div className="flex items-center justify-between border-b pb-1.5 dark:border-neutral-800">
                                            <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                                                <Camera className="size-4 text-blue-600 dark:text-blue-400" />
                                                Foto Kondisi Terupdate
                                            </span>
                                            {selectedPameran.foto_kondisi ? (
                                                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                    Tersedia
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-neutral-500">
                                                    Belum Ada
                                                </Badge>
                                            )}
                                        </div>

                                        {selectedPameran.foto_kondisi_url ? (
                                            <div className="space-y-2">
                                                <a
                                                    href={selectedPameran.foto_kondisi_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block group relative overflow-hidden rounded-lg border aspect-video bg-neutral-100 dark:bg-neutral-800"
                                                >
                                                    <img
                                                        src={selectedPameran.foto_kondisi_url}
                                                        alt="Foto Kondisi Channel"
                                                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                    />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs gap-1">
                                                        <Eye className="size-4" />
                                                        Lihat Foto Penuh
                                                    </div>
                                                </a>

                                                {selectedPameran.kondisi_updated_at && (
                                                    <div className="flex justify-between items-center text-[11px] text-neutral-500">
                                                        <span>Terakhir Diperbarui:</span>
                                                        <span className="font-medium text-neutral-700 dark:text-neutral-300">
                                                            {formatDate(selectedPameran.kondisi_updated_at)}
                                                        </span>
                                                    </div>
                                                )}

                                                {selectedPameran.catatan_kondisi && (
                                                    <div className="text-[11px] p-2 rounded bg-neutral-50 dark:bg-neutral-800 border text-neutral-700 dark:text-neutral-300 whitespace-pre-line">
                                                        <span className="font-medium block text-neutral-500 mb-0.5">Catatan:</span>
                                                        {selectedPameran.catatan_kondisi}
                                                    </div>
                                                )}

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full text-xs gap-1.5"
                                                    onClick={() => {
                                                        setIsDetailOpen(false);
                                                        handleOpenUpdateKondisi(selectedPameran);
                                                    }}
                                                >
                                                    <Camera className="size-3.5" />
                                                    Update Foto Kondisi
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <p className="text-neutral-500 italic">
                                                    Belum ada foto kondisi terupdate yang diunggah.
                                                </p>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="w-full text-xs gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300"
                                                    onClick={() => {
                                                        setIsDetailOpen(false);
                                                        handleOpenUpdateKondisi(selectedPameran);
                                                    }}
                                                >
                                                    <Camera className="size-3.5" />
                                                    Unggah Foto Kondisi
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter className="px-6 py-4 border-t bg-neutral-50 dark:bg-neutral-900/50 flex items-center justify-between sm:justify-between w-full">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Tutup
                            </Button>
                        </DialogClose>

                        {selectedPameran && selectedPameran.status === 'disetujui' && (
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setIsDetailOpen(false);
                                        handleOpenUploadPersetujuan(selectedPameran);
                                    }}
                                    className="gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300"
                                >
                                    <FileUp className="size-3.5" />
                                    Upload Persetujuan
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setIsDetailOpen(false);
                                        handleOpenUpdateKondisi(selectedPameran);
                                    }}
                                    className="gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300"
                                >
                                    <Camera className="size-3.5" />
                                    Update Kondisi
                                </Button>
                            </div>
                        )}

                        {selectedPameran && canApproveSpv && (selectedPameran.status === 'menunggu_spv' || selectedPameran.status === 'menunggu_kabag') && (
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setIsDetailOpen(false);
                                        handleOpenReject(selectedPameran);
                                    }}
                                    className="border-rose-300 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-700 dark:text-rose-300 dark:hover:bg-rose-950/40 gap-1.5"
                                >
                                    <XCircle className="size-4" />
                                    Tolak Channel
                                </Button>
                                <Button
                                    type="button"
                                    onClick={() => {
                                        setIsDetailOpen(false);
                                        handleOpenApprove(selectedPameran);
                                    }}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                                >
                                    <Check className="size-4" />
                                    Approve SPV
                                </Button>
                            </div>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Konfirmasi Approval (SPV) */}
            <Dialog open={isApproveOpen} onOpenChange={setIsApproveOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b">
                        <DialogTitle>
                            Persetujuan SPV
                        </DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menyetujui channel ini? Kode Channel MD akan otomatis diterbitkan.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto p-6 space-y-3">
                        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs space-y-2 dark:border-neutral-800 dark:bg-neutral-900">
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Dealer:</span>
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                    {selectedPameran?.dealer?.nama_dealer}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Nama Jenis Channel:</span>
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                    {selectedPameran?.jenis_pameran?.jenis_pameran}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Kecamatan:</span>
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                    {selectedPameran?.kecamatan}
                                </span>
                            </div>
                            {selectedPameran?.detail_alamat && (
                                <div className="flex flex-col gap-0.5 border-t pt-1.5 dark:border-neutral-800">
                                    <span className="text-neutral-500">Detail Alamat:</span>
                                    <span className="text-neutral-800 dark:text-neutral-200">
                                        {selectedPameran.detail_alamat}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Map Location Preview */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1">
                                    <MapPin className="size-3.5 text-red-500" />
                                    Lokasi Peta Channel
                                </span>
                                {selectedPameran?.latitude != null && selectedPameran?.longitude != null && (
                                    <a
                                        href={`https://www.google.com/maps?q=${selectedPameran.latitude},${selectedPameran.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[11px] text-blue-600 hover:underline dark:text-blue-400 inline-flex items-center gap-1"
                                    >
                                        <ExternalLink className="size-3" />
                                        Buka di Google Maps
                                    </a>
                                )}
                            </div>

                            {selectedPameran?.latitude != null && selectedPameran?.longitude != null ? (
                                <LocationPreviewMap
                                    key={`preview-${selectedPameran.id}`}
                                    latitude={Number(selectedPameran.latitude)}
                                    longitude={Number(selectedPameran.longitude)}
                                    customIconUrl={selectedPameran.jenis_pameran?.icon_map_url || null}
                                    popupText={`${selectedPameran.dealer?.nama_dealer || ''} - ${selectedPameran.kecamatan}`}
                                    otherChannels={mapPamerans}
                                    currentChannelId={selectedPameran.id}
                                    isDealer={currentUser.role === 'dealer'}
                                    currentPameran={selectedPameran}
                                    height="240px"
                                />
                            ) : (
                                <div className="flex items-center justify-center rounded-lg border border-dashed border-neutral-300 p-6 text-xs text-neutral-400 dark:border-neutral-700">
                                    <MapPin className="mr-1.5 size-4 text-neutral-400" />
                                    Titik koordinat peta belum ditentukan untuk channel ini.
                                </div>
                            )}
                        </div>

                        {/* Catatan Approval Opsional */}
                        <div className="space-y-1.5 pt-1">
                            <Label htmlFor="catatan_approval" className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                Catatan Persetujuan (Opsional)
                            </Label>
                            <Textarea
                                id="catatan_approval"
                                rows={2}
                                placeholder="Tambahkan catatan khusus untuk persetujuan ini (opsional)..."
                                value={approveForm.data.catatan_approval}
                                onChange={(e) => approveForm.setData('catatan_approval', e.target.value)}
                                disabled={approveForm.processing}
                            />
                            <InputError message={approveForm.errors.catatan_approval} />
                        </div>
                    </div>

                    <DialogFooter className="px-6 py-4 border-t bg-neutral-50 dark:bg-neutral-900/50">
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={approveForm.processing}>
                                Batal
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            onClick={handleConfirmApprove}
                            disabled={approveForm.processing}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {approveForm.processing && <Spinner className="mr-2 size-4" />}
                            Setujui & Terbitkan Kode MD
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Penolakan (Reject) */}
            <Dialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
                <DialogContent className="sm:max-w-md">
                    <form onSubmit={handleConfirmReject}>
                        <DialogHeader>
                            <DialogTitle>Tolak Channel</DialogTitle>
                            <DialogDescription>
                                Masukkan alasan atau catatan penolakan untuk channel ini.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3 py-3">
                            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs space-y-1.5 dark:border-neutral-800 dark:bg-neutral-900">
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Dealer:</span>
                                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                        {selectedPameran?.dealer?.nama_dealer}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Jenis:</span>
                                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                        {selectedPameran?.jenis_pameran?.jenis_pameran}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="catatan_penolakan">Alasan Penolakan</Label>
                                <Textarea
                                    id="catatan_penolakan"
                                    rows={3}
                                    placeholder="Contoh: Lokasi kurang strategis / jadwal bentrok dengan agenda lain..."
                                    value={rejectForm.data.catatan_penolakan}
                                    onChange={(e) => rejectForm.setData('catatan_penolakan', e.target.value)}
                                    disabled={rejectForm.processing}
                                />
                                <InputError message={rejectForm.errors.catatan_penolakan} />
                            </div>
                        </div>

                        <DialogFooter className="mt-2">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={rejectForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={rejectForm.processing}
                            >
                                {rejectForm.processing && <Spinner className="mr-2 size-4" />}
                                Tolak Channel
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialog Konfirmasi Hapus */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Channel</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus data channel di{' '}
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                {selectedPameran?.kecamatan}
                                {selectedPameran?.kabupaten ? `, ${selectedPameran.kabupaten}` : ''} ({selectedPameran?.dealer?.nama_dealer})
                            </span>
                            ? Tindakan ini tidak dapat dibatalkan.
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

            {/* Modal Import Excel */}
            <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FileSpreadsheet className="size-5 text-emerald-600 dark:text-emerald-400" />
                            Import Data Channel dari Excel
                        </DialogTitle>
                        <DialogDescription>
                            Unggah berkas Excel (.xlsx, .xls, atau .csv) untuk mengimpor jadwal channel pameran secara massal.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleImportSubmit} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="channel_excel_file">File Excel (.xlsx / .xls / .csv)</Label>
                                <a
                                    href="/pameran/template"
                                    className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                                >
                                    <Download className="size-3" />
                                    Download Template
                                </a>
                            </div>

                            <div className="border-2 border-dashed border-muted-foreground/30 hover:border-primary rounded-lg p-5 text-center cursor-pointer transition-colors bg-muted/20 hover:bg-muted/40 relative">
                                <input
                                    id="channel_excel_file"
                                    type="file"
                                    accept=".xlsx, .xls, .csv"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] || null;
                                        importForm.setData('file', file);
                                    }}
                                />
                                <div className="flex flex-col items-center justify-center gap-2 pointer-events-none">
                                    <Upload className="size-8 text-muted-foreground" />
                                    {importForm.data.file ? (
                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-sm">
                                            {importForm.data.file.name}
                                        </span>
                                    ) : (
                                        <div className="text-xs text-muted-foreground">
                                            <span className="font-medium text-foreground">Klik di sini</span> atau seret file ke area ini
                                        </div>
                                    )}
                                </div>
                            </div>
                            <InputError message={importForm.errors.file} />
                        </div>

                        <div className="rounded-lg bg-neutral-50 dark:bg-neutral-900/50 p-3 text-xs text-muted-foreground space-y-1 border border-neutral-200/60 dark:border-neutral-800">
                            <p className="font-semibold text-foreground">Format & Referensi Kolom:</p>
                            <p className="text-[11px]">
                                Kolom wajib: <span className="font-mono text-neutral-800 dark:text-neutral-200">KODE DEALER, KODE JENIS CHANNEL, MULAI SEWA, AKHIR SEWA, KECAMATAN, DETAIL ALAMAT</span>.
                            </p>
                            <p className="text-[11px] text-neutral-500">
                                Gunakan template resmi untuk melihat daftar Kode Dealer dan Kode Jenis Channel yang tersedia.
                            </p>
                        </div>

                        <DialogFooter className="mt-4">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={importForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={!importForm.data.file || importForm.processing}>
                                {importForm.processing && <Spinner className="mr-2 size-4" />}
                                Unggah & Import
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialog Upload File Persetujuan */}
            <Dialog open={isUploadPersetujuanOpen} onOpenChange={setIsUploadPersetujuanOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <FileUp className="size-5 text-blue-600 dark:text-blue-400" />
                            Upload File Persetujuan
                        </DialogTitle>
                        <DialogDescription>
                            Unggah dokumen surat/file persetujuan channel (Maksimal 2MB, format file: PDF, PPT, PPTX, XLS, XLSX).
                        </DialogDescription>
                    </DialogHeader>

                    {selectedPameran && (
                        <div className="rounded-lg border bg-neutral-50/80 dark:bg-neutral-900/50 p-3 text-xs space-y-1">
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Dealer:</span>
                                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                                    {selectedPameran.dealer?.nama_dealer} ({selectedPameran.dealer?.kode_dealer})
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Jenis Channel:</span>
                                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                                    {selectedPameran.jenis_pameran?.jenis_pameran}
                                </span>
                            </div>
                            {selectedPameran.kode_pameran_md && (
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Kode MD:</span>
                                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                        {selectedPameran.kode_pameran_md}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {selectedPameran?.file_persetujuan_url && (
                        <div className="flex items-center justify-between p-3 rounded-lg border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/30 text-xs">
                            <div className="flex items-center gap-2 min-w-0 pr-2">
                                <FileCheck className="size-4 text-emerald-600 shrink-0" />
                                <div className="truncate">
                                    <p className="font-medium text-emerald-950 dark:text-emerald-200 truncate">
                                        {selectedPameran.file_persetujuan_nama || 'File Persetujuan Aktif'}
                                    </p>
                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                                        File sudah ada. Unggah file baru di bawah jika ingin menggantinya.
                                    </p>
                                </div>
                            </div>
                            <a
                                href={selectedPameran.file_persetujuan_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-300 shrink-0"
                            >
                                <Download className="size-3.5" />
                                Unduh
                            </a>
                        </div>
                    )}

                    <form onSubmit={handleUploadPersetujuanSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="file_persetujuan">Pilih Dokumen Persetujuan</Label>
                            <div className="relative flex min-h-32 flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4 text-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer">
                                <input
                                    id="file_persetujuan"
                                    type="file"
                                    accept=".pdf,.ppt,.pptx,.xls,.xlsx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] || null;
                                        persetujuanForm.setData('file', file);
                                    }}
                                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                                    disabled={persetujuanForm.processing}
                                />
                                <div className="flex flex-col items-center gap-2 pointer-events-none">
                                    <Upload className="size-8 text-neutral-400" />
                                    {persetujuanForm.data.file ? (
                                        <div className="space-y-0.5">
                                            <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-sm">
                                                {persetujuanForm.data.file.name}
                                            </span>
                                            <p className="text-[11px] text-neutral-500">
                                                {(persetujuanForm.data.file.size / 1024 / 1024).toFixed(2)} MB
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                            <span className="font-medium text-neutral-900 dark:text-neutral-100">Klik di sini</span> atau seret file dokumen
                                            <p className="text-[11px] mt-1 text-neutral-400">Maks. 2MB (PDF, PPT, PPTX, XLS, XLSX)</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <InputError message={persetujuanForm.errors.file} />
                        </div>

                        <DialogFooter className="mt-4">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={persetujuanForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={!persetujuanForm.data.file || persetujuanForm.processing}>
                                {persetujuanForm.processing && <Spinner className="mr-2 size-4" />}
                                Unggah File Persetujuan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialog Update Kondisi Channel */}
            <Dialog open={isUpdateKondisiOpen} onOpenChange={setIsUpdateKondisiOpen}>
                <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b">
                        <DialogTitle className="flex items-center gap-2">
                            <Camera className="size-5 text-amber-600 dark:text-amber-400" />
                            Update Kondisi Channel
                        </DialogTitle>
                        <DialogDescription>
                            Unggah foto kondisi terkini titik channel pameran (Maks. 5MB, JPG/PNG/WEBP).
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUpdateKondisiSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
                        {selectedPameran && (
                            <div className="rounded-lg border bg-neutral-50/80 dark:bg-neutral-900/50 p-3 text-xs space-y-1">
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Dealer:</span>
                                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                                        {selectedPameran.dealer?.nama_dealer}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Jenis Channel:</span>
                                    <span className="font-medium text-neutral-800 dark:text-neutral-200">
                                        {selectedPameran.jenis_pameran?.jenis_pameran}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Lokasi:</span>
                                    <span className="text-neutral-700 dark:text-neutral-300">
                                        {selectedPameran.kecamatan}{selectedPameran.kabupaten ? `, ${selectedPameran.kabupaten}` : ''}
                                    </span>
                                </div>
                            </div>
                        )}

                        {selectedPameran?.foto_kondisi_url && !kondisiPreview && (
                            <div className="space-y-1.5">
                                <Label className="text-xs text-neutral-500">Foto Kondisi Sebelumnya:</Label>
                                <div className="relative rounded-lg overflow-hidden border aspect-video bg-neutral-100 dark:bg-neutral-800">
                                    <img
                                        src={selectedPameran.foto_kondisi_url}
                                        alt="Foto Kondisi Sebelumnya"
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[11px] px-3 py-1.5 flex justify-between items-center">
                                        <span>Diperbarui: {formatDate(selectedPameran.kondisi_updated_at || '')}</span>
                                        <a
                                            href={selectedPameran.foto_kondisi_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="underline hover:text-neutral-200"
                                        >
                                            Lihat Penuh
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="foto_kondisi">Unggah Foto Kondisi Baru</Label>
                            <div className="relative flex min-h-36 flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4 text-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer">
                                <input
                                    id="foto_kondisi"
                                    type="file"
                                    accept="image/jpeg,image/png,image/jpg,image/webp"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] || null;
                                        kondisiForm.setData('foto', file);
                                        if (file) {
                                            setKondisiPreview(URL.createObjectURL(file));
                                        } else {
                                            setKondisiPreview(null);
                                        }
                                    }}
                                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                                    disabled={kondisiForm.processing}
                                />
                                {kondisiPreview ? (
                                    <div className="space-y-2 pointer-events-none">
                                        <img
                                            src={kondisiPreview}
                                            alt="Preview Foto Baru"
                                            className="max-h-40 rounded-md object-contain mx-auto border"
                                        />
                                        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                            Foto baru terpilih. Klik atau seret untuk mengganti.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2 pointer-events-none">
                                        <Camera className="size-8 text-neutral-400" />
                                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                            <span className="font-medium text-neutral-900 dark:text-neutral-100">Klik di sini</span> untuk memilih foto kondisi
                                            <p className="text-[11px] mt-1 text-neutral-400">Maks. 5MB (JPG, JPEG, PNG, WEBP)</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <InputError message={kondisiForm.errors.foto} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="catatan_kondisi">Catatan Kondisi (Opsional)</Label>
                            <Textarea
                                id="catatan_kondisi"
                                placeholder="Contoh: Kondisi tenda bersih, banner terpasang rapi, display unit motor aman..."
                                value={kondisiForm.data.catatan_kondisi}
                                onChange={(e) => kondisiForm.setData('catatan_kondisi', e.target.value)}
                                rows={3}
                                disabled={kondisiForm.processing}
                            />
                            <InputError message={kondisiForm.errors.catatan_kondisi} />
                        </div>

                        <DialogFooter className="pt-2">
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={kondisiForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={!kondisiForm.data.foto || kondisiForm.processing}>
                                {kondisiForm.processing && <Spinner className="mr-2 size-4" />}
                                Simpan Foto Kondisi
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

PameranIndex.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Channel',
            href: dashboard(),
        },
        {
            title: 'Channel',
            href: pameranRoute.index(),
        },
    ],
};
