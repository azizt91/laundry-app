<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $query = Customer::query()->with('branch');
        
        $user = request()->user();

        if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
            $query->where('branch_id', $user->branch_id);
        } elseif (request('branch_id')) {
            $query->where('branch_id', request('branch_id'));
        }
        if (request('q')) {
            $q = '%'.request('q').'%';
            $query->where(function ($w) use ($q) {
                $w->where('name', 'like', $q)->orWhere('phone', 'like', $q);
            });
        }
        return $query->orderBy('name')->paginate(20);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        try {
            $user = $request->user();
            $data = $request->validate([
                'branch_id' => ['required', 'exists:branches,id'],
                'name' => ['required', 'string', 'max:255'],
                'phone' => ['nullable', 'string', 'max:32'],
                'address' => ['nullable', 'string', 'max:255'],
            ], [
                'branch_id.required' => 'Cabang wajib dipilih',
                'branch_id.exists' => 'Cabang tidak ditemukan',
                'name.required' => 'Nama wajib diisi',
            ]);

            // Enforce branch for restricted users
            if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
                $data['branch_id'] = $user->branch_id;
            }

            $customer = Customer::create($data);
            return response()->json($customer, 201);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menyimpan pelanggan'], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(Customer $customer)
    {
        return $customer->load('branch');
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            $customer = Customer::findOrFail($id);
            $user = $request->user();

            // Check authorization
            if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
                if ((int)$customer->branch_id !== (int)$user->branch_id) {
                    return response()->json(['message' => 'Unauthorized action. Branch mismatch.'], 403);
                }
            }

            \Illuminate\Support\Facades\Log::info('Customer Update Manual', ['id' => $id]);
            $data = $request->validate([
                'branch_id' => ['sometimes', 'exists:branches,id'],
                'name' => ['sometimes', 'string', 'max:255'],
                'phone' => ['nullable', 'string', 'max:32'],
                'address' => ['nullable', 'string', 'max:255'],
            ], [
                'branch_id.exists' => 'Cabang tidak ditemukan',
            ]);

            // Prevent changing branch for restricted users
            if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
                unset($data['branch_id']);
            }

            $customer->update($data);
            return response()->json($customer);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat memperbarui pelanggan'], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        try {
            $customer = Customer::findOrFail($id);
            $user = request()->user();

            // Check authorization
            if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
                if ((int)$customer->branch_id !== (int)$user->branch_id) {
                    return response()->json(['message' => 'Unauthorized action. Branch mismatch.'], 403);
                }
            }

            \Illuminate\Support\Facades\Log::info('Customer Destroy Manual', ['id' => $id]);
            $customer->delete();
            return response()->noContent();
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menghapus pelanggan'], 500);
        }
    }
}
