import { Head, router, useForm } from '@inertiajs/react';
import {
    BookmarkCheck,
    ChevronLeft,
    ChevronRight,
    ImageIcon,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import InputError from '@/components/input-error';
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
import brandsRoute from '@/routes/brands';
import type { Brand, Category, PaginatedBrands } from '@/types';

interface BrandsIndexProps {
    brands: PaginatedBrands;
    categories: Category[];
    filters: {
        search?: string;
    };
}

export default function BrandsIndex({ brands, categories, filters }: BrandsIndexProps) {
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    // File input refs for clearing
    const createFileInputRef = useRef<HTMLInputElement>(null);
    const editFileInputRef = useRef<HTMLInputElement>(null);

    // Previews for uploaded pinpoint image
    const [createPreview, setCreatePreview] = useState<string | null>(null);
    const [editPreview, setEditPreview] = useState<string | null>(null);
    const [removeExistingIcon, setRemoveExistingIcon] = useState(false);

    // Create Form
    const createForm = useForm<{
        nama_brand: string;
        category_id: string | number;
        icon_map: File | null;
    }>({
        nama_brand: '',
        category_id: '',
        icon_map: null,
    });

    // Edit Form
    const editForm = useForm<{
        nama_brand: string;
        category_id: string | number;
        icon_map: File | null;
        remove_icon_map: boolean;
    }>({
        nama_brand: '',
        category_id: '',
        icon_map: null,
        remove_icon_map: false,
    });

    // Delete Form
    const deleteForm = useForm({});

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            brandsRoute.index.url({
                query: { search: searchQuery || undefined },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const handleResetSearch = () => {
        setSearchQuery('');
        router.get(
            brandsRoute.index.url(),
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const handleOpenCreate = () => {
        createForm.reset();
        createForm.clearErrors();
        setCreatePreview(null);
        if (createFileInputRef.current) {
            createFileInputRef.current.value = '';
        }
        setIsCreateOpen(true);
    };

    const handleCreateFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        createForm.setData('icon_map', file);
        if (file) {
            setCreatePreview(URL.createObjectURL(file));
        } else {
            setCreatePreview(null);
        }
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        createForm.transform((data) => ({
            ...data,
            category_id: data.category_id === '' ? '' : Number(data.category_id),
        }));
        createForm.post(brandsRoute.store.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setCreatePreview(null);
                setIsCreateOpen(false);
            },
        });
    };

    const handleOpenEdit = (brand: Brand) => {
        setSelectedBrand(brand);
        editForm.setData({
            nama_brand: brand.nama_brand,
            category_id: brand.category_id ? String(brand.category_id) : '',
            icon_map: null,
            remove_icon_map: false,
        });
        editForm.clearErrors();
        setEditPreview(null);
        setRemoveExistingIcon(false);
        if (editFileInputRef.current) {
            editFileInputRef.current.value = '';
        }
        setIsEditOpen(true);
    };

    const handleEditFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        editForm.setData((prev) => ({
            ...prev,
            icon_map: file,
            remove_icon_map: false,
        }));
        setRemoveExistingIcon(false);

        if (file) {
            setEditPreview(URL.createObjectURL(file));
        } else {
            setEditPreview(null);
        }
    };

    const handleRemoveEditIcon = () => {
        setRemoveExistingIcon(true);
        setEditPreview(null);
        editForm.setData((prev) => ({
            ...prev,
            icon_map: null,
            remove_icon_map: true,
        }));
        if (editFileInputRef.current) {
            editFileInputRef.current.value = '';
        }
    };

    const handleEditSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedBrand) return;

        router.post(
            brandsRoute.update.url(selectedBrand.id),
            {
                _method: 'PUT',
                nama_brand: editForm.data.nama_brand,
                category_id: editForm.data.category_id === '' ? '' : Number(editForm.data.category_id),
                icon_map: editForm.data.icon_map,
                remove_icon_map: editForm.data.remove_icon_map ? 1 : 0,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => setIsUpdating(true),
                onFinish: () => setIsUpdating(false),
                onSuccess: () => {
                    setIsEditOpen(false);
                    setSelectedBrand(null);
                    setEditPreview(null);
                },
                onError: (errors) => {
                    editForm.setError(errors as Record<string, string>);
                },
            },
        );
    };

    const handleOpenDelete = (brand: Brand) => {
        setSelectedBrand(brand);
        deleteForm.clearErrors();
        setIsDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!selectedBrand) return;

        deleteForm.delete(brandsRoute.destroy.url(selectedBrand.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleteOpen(false);
                setSelectedBrand(null);
            },
        });
    };

    return (
        <>
            <Head title="Master Brand" />

            <div className="flex flex-col gap-6 p-4 md:p-6">
                {/* Page Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <BookmarkCheck className="size-6 text-primary" />
                            <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                Master Brand
                            </h1>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                            Kelola data merek / brand produk pameran beserta kategorinya.
                        </p>
                    </div>
                    <Button onClick={handleOpenCreate} className="sm:w-auto">
                        <Plus className="mr-2 size-4" />
                        Tambah Brand
                    </Button>
                </div>

                {/* Filters & Actions */}
                <Card className="p-4">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Cari nama brand atau kategori..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9 pr-8"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={handleResetSearch}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button type="submit" variant="secondary">
                                Cari
                            </Button>
                            {filters.search && (
                                <Button type="button" variant="outline" onClick={handleResetSearch}>
                                    Reset
                                </Button>
                            )}
                        </div>
                    </form>
                </Card>

                {/* Table Data */}
                <Card className="overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-16">#</TableHead>
                                <TableHead>Nama Brand</TableHead>
                                <TableHead>Kategori</TableHead>
                                <TableHead>Image Pinpoint</TableHead>
                                <TableHead>Tanggal Dibuat</TableHead>
                                <TableHead className="w-28 text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {brands.data.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                        Data brand tidak ditemukan.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                brands.data.map((item, index) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-medium text-muted-foreground">
                                            {(brands.current_page - 1) * brands.per_page + index + 1}
                                        </TableCell>
                                        <TableCell className="font-semibold text-foreground">
                                            {item.nama_brand}
                                        </TableCell>
                                        <TableCell>
                                            {item.category ? (
                                                <Badge variant="outline" className="font-medium">
                                                    {item.category.nama_kategori}
                                                </Badge>
                                            ) : (
                                                <span className="text-xs text-muted-foreground italic">
                                                    - Tanpa Kategori -
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {item.icon_map_url ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="flex size-9 items-center justify-center rounded-md border bg-neutral-50 p-1 dark:bg-neutral-900">
                                                        <img
                                                            src={item.icon_map_url}
                                                            alt={item.nama_brand}
                                                            className="size-7 object-contain"
                                                        />
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">
                                                        Tersedia
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1.5 text-muted-foreground">
                                                    <MapPin className="size-4 opacity-50" />
                                                    <span className="text-xs italic">Tanpa Pinpoint</span>
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground text-sm">
                                            {new Date(item.created_at).toLocaleDateString('id-ID', {
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric',
                                            })}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleOpenEdit(item)}
                                                    title="Edit Brand"
                                                >
                                                    <Pencil className="size-4 text-muted-foreground hover:text-foreground" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleOpenDelete(item)}
                                                    title="Hapus Brand"
                                                >
                                                    <Trash2 className="size-4 text-destructive hover:text-destructive/80" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination */}
                    {brands.total > brands.per_page && (
                        <div className="flex items-center justify-between border-t px-4 py-3 sm:px-6">
                            <p className="text-xs text-muted-foreground">
                                Menampilkan {brands.from} - {brands.to} dari {brands.total} data
                            </p>
                            <div className="flex items-center gap-1">
                                {brands.prev_page_url ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get(brands.prev_page_url!)}
                                    >
                                        <ChevronLeft className="mr-1 size-4" />
                                        Prev
                                    </Button>
                                ) : (
                                    <Button variant="outline" size="sm" disabled>
                                        <ChevronLeft className="mr-1 size-4" />
                                        Prev
                                    </Button>
                                )}

                                {brands.next_page_url ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.get(brands.next_page_url!)}
                                    >
                                        Next
                                        <ChevronRight className="ml-1 size-4" />
                                    </Button>
                                ) : (
                                    <Button variant="outline" size="sm" disabled>
                                        Next
                                        <ChevronRight className="ml-1 size-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* Modal Tambah Brand */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <form onSubmit={handleCreateSubmit}>
                        <DialogHeader>
                            <DialogTitle>Tambah Brand Baru</DialogTitle>
                            <DialogDescription>
                                Masukkan nama brand baru dan pilih kategori terkait.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="create_nama_brand">Nama Brand</Label>
                                <Input
                                    id="create_nama_brand"
                                    placeholder="Contoh: Vario 160, Beat, HR-V"
                                    value={createForm.data.nama_brand}
                                    onChange={(e) => createForm.setData('nama_brand', e.target.value)}
                                    disabled={createForm.processing}
                                    autoFocus
                                />
                                <InputError message={createForm.errors.nama_brand} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="create_category_id">Kategori</Label>
                                <Select
                                    value={createForm.data.category_id ? String(createForm.data.category_id) : 'none'}
                                    onValueChange={(val) => createForm.setData('category_id', val === 'none' ? '' : val)}
                                    disabled={createForm.processing}
                                >
                                    <SelectTrigger id="create_category_id" className="w-full">
                                        <SelectValue placeholder="Pilih Kategori" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">-- Tanpa Kategori --</SelectItem>
                                        {categories.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.nama_kategori}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={createForm.errors.category_id} />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="create_icon_map">Image Pinpoint</Label>
                                    <span className="text-xs text-muted-foreground">Opsional (Bisa Kosong)</span>
                                </div>

                                <div className="flex items-center gap-3">
                                    {createPreview ? (
                                        <div className="relative size-14 shrink-0 rounded-lg border bg-neutral-50 p-1.5 dark:bg-neutral-900">
                                            <img
                                                src={createPreview}
                                                alt="Preview Pinpoint"
                                                className="size-full object-contain"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setCreatePreview(null);
                                                    createForm.setData('icon_map', null);
                                                    if (createFileInputRef.current) {
                                                        createFileInputRef.current.value = '';
                                                    }
                                                }}
                                                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-red-500 text-white shadow-xs hover:bg-red-600"
                                            >
                                                <X className="size-3" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-dashed bg-neutral-50/50 text-neutral-400 dark:bg-neutral-900/50">
                                            <ImageIcon className="size-6 opacity-40" />
                                        </div>
                                    )}

                                    <div className="flex-1">
                                        <input
                                            ref={createFileInputRef}
                                            id="create_icon_map"
                                            type="file"
                                            accept="image/png,image/jpeg,image/svg+xml,image/webp"
                                            onChange={handleCreateFileChange}
                                            disabled={createForm.processing}
                                            className="text-muted-foreground file:border-input file:text-foreground file:hover:bg-accent block w-full text-xs file:mr-2 file:rounded-md file:border file:bg-transparent file:px-2.5 file:py-1 file:text-xs file:font-medium"
                                        />
                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                            Format: PNG, SVG, JPG, WebP (maks. 2MB)
                                        </p>
                                    </div>
                                </div>
                                <InputError message={createForm.errors.icon_map} />
                            </div>
                        </div>

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={createForm.processing}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={createForm.processing}>
                                {createForm.processing && <Spinner className="mr-2 size-4" />}
                                Simpan Brand
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Edit Brand */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent className="sm:max-w-md">
                    <form onSubmit={handleEditSubmit}>
                        <DialogHeader>
                            <DialogTitle>Edit Brand</DialogTitle>
                            <DialogDescription>
                                Perbarui nama brand dan kategorinya.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit_nama_brand">Nama Brand</Label>
                                <Input
                                    id="edit_nama_brand"
                                    value={editForm.data.nama_brand}
                                    onChange={(e) => editForm.setData('nama_brand', e.target.value)}
                                    disabled={isUpdating}
                                    autoFocus
                                />
                                <InputError message={editForm.errors.nama_brand} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="edit_category_id">Kategori</Label>
                                <Select
                                    value={editForm.data.category_id ? String(editForm.data.category_id) : 'none'}
                                    onValueChange={(val) => editForm.setData('category_id', val === 'none' ? '' : val)}
                                    disabled={isUpdating}
                                >
                                    <SelectTrigger id="edit_category_id" className="w-full">
                                        <SelectValue placeholder="Pilih Kategori" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">-- Tanpa Kategori --</SelectItem>
                                        {categories.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.nama_kategori}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={editForm.errors.category_id} />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="edit_icon_map">Image Pinpoint</Label>
                                    <span className="text-xs text-muted-foreground">Opsional (Bisa Kosong)</span>
                                </div>

                                <div className="flex items-center gap-3">
                                    {editPreview ? (
                                        <div className="relative size-14 shrink-0 rounded-lg border bg-neutral-50 p-1.5 dark:bg-neutral-900">
                                            <img
                                                src={editPreview}
                                                alt="Preview Baru"
                                                className="size-full object-contain"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditPreview(null);
                                                    editForm.setData('icon_map', null);
                                                    if (editFileInputRef.current) {
                                                        editFileInputRef.current.value = '';
                                                    }
                                                }}
                                                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-red-500 text-white shadow-xs hover:bg-red-600"
                                            >
                                                <X className="size-3" />
                                            </button>
                                        </div>
                                    ) : selectedBrand?.icon_map_url && !removeExistingIcon ? (
                                        <div className="relative size-14 shrink-0 rounded-lg border bg-neutral-50 p-1.5 dark:bg-neutral-900">
                                            <img
                                                src={selectedBrand.icon_map_url}
                                                alt={selectedBrand.nama_brand}
                                                className="size-full object-contain"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleRemoveEditIcon}
                                                title="Hapus image pinpoint saat ini"
                                                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-red-500 text-white shadow-xs hover:bg-red-600"
                                            >
                                                <X className="size-3" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-dashed bg-neutral-50/50 text-neutral-400 dark:bg-neutral-900/50">
                                            <ImageIcon className="size-6 opacity-40" />
                                        </div>
                                    )}

                                    <div className="flex-1">
                                        <input
                                            ref={editFileInputRef}
                                            id="edit_icon_map"
                                            type="file"
                                            accept="image/png,image/jpeg,image/svg+xml,image/webp"
                                            onChange={handleEditFileChange}
                                            disabled={isUpdating}
                                            className="text-muted-foreground file:border-input file:text-foreground file:hover:bg-accent block w-full text-xs file:mr-2 file:rounded-md file:border file:bg-transparent file:px-2.5 file:py-1 file:text-xs file:font-medium"
                                        />
                                        <div className="mt-1 flex items-center justify-between">
                                            <p className="text-[11px] text-muted-foreground">
                                                Unggah file untuk mengganti pinpoint
                                            </p>
                                            {selectedBrand?.icon_map_url && !removeExistingIcon && (
                                                <button
                                                    type="button"
                                                    onClick={handleRemoveEditIcon}
                                                    className="text-[11px] text-red-500 hover:underline"
                                                >
                                                    Hapus Pinpoint
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <InputError message={editForm.errors.icon_map} />
                            </div>
                        </div>

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline" disabled={isUpdating}>
                                    Batal
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={isUpdating}>
                                {isUpdating && <Spinner className="mr-2 size-4" />}
                                Simpan Perubahan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Konfirmasi Hapus */}
            <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Brand?</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus brand &quot;
                            <span className="font-semibold text-foreground">
                                {selectedBrand?.nama_brand}
                            </span>
                            &quot;? Tindakan ini tidak dapat dibatalkan.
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
        </>
    );
}
