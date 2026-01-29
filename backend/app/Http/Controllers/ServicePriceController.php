<?php

namespace App\Http\Controllers;

use App\Models\ServicePrice;
use Illuminate\Http\Request;

class ServicePriceController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $user = request()->user();
        $query = ServicePrice::query()->with(['branch', 'serviceType']);
        
        if ($user && $user->branch_id) {
            $query->where('branch_id', $user->branch_id);
        } elseif (request('branch_id')) {
            $query->where('branch_id', request('branch_id'));
        }
        
        return $query->orderBy('branch_id')->orderBy('service_type_id')->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'branch_id' => ['required', 'exists:branches,id'],
                'service_type_id' => ['required', 'exists:service_types,id'],
                'price_per_unit' => ['required', 'numeric', 'min:0'],
            ], [
                'branch_id.required' => 'Cabang wajib dipilih',
                'branch_id.exists' => 'Cabang tidak ditemukan',
                'service_type_id.required' => 'Layanan wajib dipilih',
                'service_type_id.exists' => 'Layanan tidak ditemukan',
                'price_per_unit.required' => 'Harga wajib diisi',
                'price_per_unit.numeric' => 'Harga harus angka',
            ]);

            $user = $request->user();
            if ($user && $user->branch_id && $user->branch_id != $data['branch_id']) {
                return response()->json(['message' => 'Anda tidak berhak menambah harga untuk cabang ini'], 403);
            }

            $price = ServicePrice::updateOrCreate(
                ['branch_id' => $data['branch_id'], 'service_type_id' => $data['service_type_id']],
                ['price_per_unit' => $data['price_per_unit']]
            );
            return response()->json($price->load(['branch', 'serviceType']), 201);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menyimpan harga'], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(ServicePrice $servicePrice)
    {
        return $servicePrice->load(['branch', 'serviceType']);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            $servicePrice = ServicePrice::findOrFail($id);
            
            $user = $request->user();
            if ($user && $user->branch_id && $user->branch_id != $servicePrice->branch_id) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }

            $data = $request->validate([
                'price_per_unit' => ['required', 'numeric', 'min:0'],
            ], [
                'price_per_unit.required' => 'Harga wajib diisi',
                'price_per_unit.numeric' => 'Harga harus angka',
            ]);
            $servicePrice->update($data);
            return response()->json($servicePrice->load(['branch', 'serviceType']));
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat memperbarui harga'], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        try {
            $servicePrice = ServicePrice::findOrFail($id);
            
            $user = request()->user();
            if ($user && $user->branch_id && $user->branch_id != $servicePrice->branch_id) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }

            $servicePrice->delete();
            return response()->noContent();
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menghapus harga'], 500);
        }
    }
}
