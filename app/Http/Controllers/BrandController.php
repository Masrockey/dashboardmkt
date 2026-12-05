<?php

namespace App\Http\Controllers;

use App\Http\Requests\BrandStoreRequest;
use App\Http\Requests\BrandUpdateRequest;
use App\Models\Brand;
use App\Models\Category;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class BrandController extends Controller
{
    /**
     * Display a listing of brands.
     */
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();

        $brands = Brand::query()
            ->with('category')
            ->when($search !== '', function (Builder $query) use ($search) {
                $query->where(function (Builder $subQuery) use ($search) {
                    $subQuery->where('nama_brand', 'like', "%{$search}%")
                        ->orWhereHas('category', function (Builder $catQuery) use ($search) {
                            $catQuery->where('nama_kategori', 'like', "%{$search}%");
                        });
                });
            })
            ->latest('id')
            ->paginate(10)
            ->withQueryString();

        $categories = Category::query()
            ->orderBy('nama_kategori')
            ->get(['id', 'nama_kategori']);

        return Inertia::render('brands/index', [
            'brands' => $brands,
            'categories' => $categories,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    /**
     * Store a newly created brand in storage.
     */
    public function store(BrandStoreRequest $request): RedirectResponse
    {
        $data = $request->safe()->only(['nama_brand', 'category_id']);

        if ($request->hasFile('icon_map')) {
            $data['icon_map'] = $request->file('icon_map')->store('icons/brands', 'public');
        } else {
            $data['icon_map'] = null;
        }

        Brand::create($data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Brand berhasil ditambahkan.',
        ]);

        return to_route('brands.index');
    }

    /**
     * Update the specified brand in storage.
     */
    public function update(BrandUpdateRequest $request, Brand $brand): RedirectResponse
    {
        $data = $request->safe()->only(['nama_brand', 'category_id']);

        if ($request->boolean('remove_icon_map')) {
            if ($brand->icon_map && Storage::disk('public')->exists($brand->icon_map)) {
                Storage::disk('public')->delete($brand->icon_map);
            }

            $data['icon_map'] = null;
        } elseif ($request->hasFile('icon_map')) {
            if ($brand->icon_map && Storage::disk('public')->exists($brand->icon_map)) {
                Storage::disk('public')->delete($brand->icon_map);
            }

            $data['icon_map'] = $request->file('icon_map')->store('icons/brands', 'public');
        }

        $brand->update($data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Brand berhasil diperbarui.',
        ]);

        return to_route('brands.index');
    }

    /**
     * Remove the specified brand from storage.
     */
    public function destroy(Brand $brand): RedirectResponse
    {
        if ($brand->icon_map && Storage::disk('public')->exists($brand->icon_map)) {
            Storage::disk('public')->delete($brand->icon_map);
        }

        $brand->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Brand berhasil dihapus.',
        ]);

        return to_route('brands.index');
    }
}
