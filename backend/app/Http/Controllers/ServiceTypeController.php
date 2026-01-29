<?php

namespace App\Http\Controllers;

use App\Models\ServiceType;
use Illuminate\Http\Request;

class ServiceTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return ServiceType::orderBy('name')->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'name' => ['required', 'string', 'max:255'],
                'pricing_unit' => ['required', 'in:kg,item'],
            ], [
                'name.required' => 'Nama layanan wajib diisi',
                'pricing_unit.required' => 'Satuan wajib dipilih',
            ]);
            $type = ServiceType::create($data);
            return response()->json($type, 201);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menyimpan layanan'], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(ServiceType $serviceType)
    {
        return $serviceType;
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            $serviceType = ServiceType::findOrFail($id);
            $data = $request->validate([
                'name' => ['sometimes', 'string', 'max:255'],
                'pricing_unit' => ['sometimes', 'in:kg,item'],
            ]);
            $serviceType->update($data);
            return response()->json($serviceType);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat memperbarui layanan'], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        try {
            $serviceType = ServiceType::findOrFail($id);
            $serviceType->delete();
            return response()->noContent();
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menghapus layanan'], 500);
        }
    }
}
