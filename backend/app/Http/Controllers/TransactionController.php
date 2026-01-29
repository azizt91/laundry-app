<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Models\ServicePrice;
use App\Models\ServiceType;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class TransactionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $query = Transaction::query()->with(['customer', 'branch', 'serviceType', 'details.serviceType']);
        
        $user = request()->user();
        if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
            $query->where('branch_id', $user->branch_id);
        } elseif (request('branch_id')) {
            $query->where('branch_id', request('branch_id'));
        }
        if (request('status')) {
            $query->where('status', request('status'));
        }
        if (request('q')) {
            $q = '%'.request('q').'%';
            $query->where(function ($w) use ($q) {
                $w->where('code', 'like', $q)->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', $q));
            });
        }
        return $query->orderByDesc('created_at')->paginate(20);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'branch_id' => ['required', 'exists:branches,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.service_type_id' => ['required', 'exists:service_types,id'],
            'items.*.weight' => ['nullable', 'numeric', 'min:0'],
            'items.*.quantity' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'customer_id.required' => 'Pelanggan wajib dipilih',
            'branch_id.required' => 'Cabang wajib dipilih',
            'items.required' => 'Keranjang belanja tidak boleh kosong',
        ]);

        try {
            DB::beginTransaction();

            $totalPrice = 0;
            $detailsData = [];
            $firstItem = null;

            foreach ($request->items as $index => $item) {
                $serviceType = ServiceType::findOrFail($item['service_type_id']);
                $price = ServicePrice::where('branch_id', $request->branch_id)
                    ->where('service_type_id', $item['service_type_id'])
                    ->first();

                if (!$price) {
                    throw new \Exception("Harga layanan {$serviceType->name} belum diatur untuk cabang ini.");
                }

                $units = $serviceType->pricing_unit === 'kg' ? ($item['weight'] ?? 0) : ($item['quantity'] ?? 0);
                $subtotal = round($units * (float) $price->price_per_unit, 2);
                $totalPrice += $subtotal;

                $detailsData[] = [
                    'service_type_id' => $item['service_type_id'],
                    'price_per_unit' => $price->price_per_unit,
                    'quantity' => $units,
                    'subtotal' => $subtotal,
                ];

                if ($index === 0) {
                    $firstItem = $item;
                }
            }

            $txn = Transaction::create([
                'code' => strtoupper(Str::random(8)),
                'customer_id' => $request->customer_id,
                'branch_id' => $request->branch_id,
                'user_id' => $request->user()->id,
                'service_type_id' => $firstItem['service_type_id'], // Primary service (fallback)
                'weight' => $firstItem['weight'] ?? null,
                'quantity' => $firstItem['quantity'] ?? null,
                'status' => 'received',
                'total_price' => $totalPrice,
                'notes' => $request->notes ?? null,
            ]);

            foreach ($detailsData as $detail) {
                $txn->details()->create($detail);
            }

            DB::commit();

            return response()->json($txn->load(['customer', 'branch', 'serviceType', 'details.serviceType']), 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            \Illuminate\Support\Facades\Log::error($e);
            return response()->json(['message' => 'Terjadi kesalahan saat membuat transaksi: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(Transaction $transaction)
    {
        return $transaction->load(['customer', 'branch', 'serviceType', 'details.serviceType']);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        try {
            $transaction = Transaction::findOrFail($id);
            
            // Only allow edit if status is 'received'
            if ($transaction->status !== 'received' && !$request->user()->hasRole('Owner')) {
                 return response()->json(['message' => 'Transaksi hanya dapat diedit saat status "Diterima"'], 403);
            }

            $request->validate([
                'items' => ['required', 'array', 'min:1'],
                'items.*.service_type_id' => ['required', 'exists:service_types,id'],
                'items.*.weight' => ['nullable', 'numeric', 'min:0'],
                'items.*.quantity' => ['nullable', 'integer', 'min:0'],
                'notes' => ['nullable', 'string', 'max:1000'],
            ]);

            DB::beginTransaction();

            $totalPrice = 0;
            // We will delete existing details and recreate them to ensure sync
            // Alternatively, we could update them, but recreation is cleaner for "full edit"
            $transaction->details()->delete();

            $firstItem = null;

            foreach ($request->items as $index => $itemData) {
                $serviceType = ServiceType::findOrFail($itemData['service_type_id']);
                $price = ServicePrice::where('branch_id', $transaction->branch_id)
                    ->where('service_type_id', $itemData['service_type_id'])
                    ->first();
                
                if (!$price) {
                    throw new \Exception("Harga layanan {$serviceType->name} belum diatur untuk cabang ini.");
                }

                $units = $serviceType->pricing_unit === 'kg' ? ($itemData['weight'] ?? 0) : ($itemData['quantity'] ?? 0);
                $subtotal = round($units * (float) $price->price_per_unit, 2);
                $totalPrice += $subtotal;

                $transaction->details()->create([
                    'service_type_id' => $itemData['service_type_id'],
                    'price_per_unit' => $price->price_per_unit,
                    'quantity' => $units,
                    'subtotal' => $subtotal,
                ]);

                if ($index === 0) {
                    $firstItem = $itemData;
                }
            }

            // Update main transaction totals and fallback fields
            $transaction->update([
                'total_price' => $totalPrice,
                'notes' => $request->notes ?? null,
                // Optional: update fallback fields if needed for legacy support
                'service_type_id' => $firstItem['service_type_id'],
                'weight' => $firstItem['weight'] ?? null,
                'quantity' => $firstItem['quantity'] ?? null,
            ]);

            DB::commit();
            return response()->json($transaction->load(['customer', 'branch', 'serviceType', 'details.serviceType']));

        } catch (\Throwable $e) {
            DB::rollBack();
            \Illuminate\Support\Facades\Log::error($e);
            return response()->json(['message' => 'Terjadi kesalahan saat memperbarui transaksi: ' . $e->getMessage()], 500);
        }
    }

    public function updateStatus(Request $request, $id)
    {
        try {
            $transaction = Transaction::findOrFail($id);
            
            $request->validate([
                'status' => ['required', 'in:received,washing,drying,ironing,ready,picked_up,cancelled']
            ]);

            $transaction->status = $request->status;
            $transaction->save();
            
            // WhatsApp Gateway Trigger
            if ($transaction->status === 'ready') {
                try {
                    $setting = \App\Models\ReceiptSetting::where('branch_id', $transaction->branch_id)->first();
                    if ($setting && $setting->whatsapp_enabled && $setting->whatsapp_token) {
                        $customer = $transaction->customer;
                        if ($customer && $customer->phone) {
                            $message = $setting->whatsapp_template ?? 'Halo {name}, laundry Anda dengan nota {invoice} sudah Siap. Total Rp {total}. Terima kasih.';
                            $message = str_replace(
                                ['{name}', '{invoice}', '{total}'],
                                [$customer->name, $transaction->code, number_format($transaction->total_price, 0, ',', '.')],
                                $message
                            );

                            \Illuminate\Support\Facades\Http::withHeaders([
                                'Authorization' => $setting->whatsapp_token,
                            ])->post('https://api.fonnte.com/send', [
                                'target' => $customer->phone,
                                'message' => $message,
                            ]);
                        }
                    }
                } catch (\Throwable $e) {
                    // Ignore WhatsApp errors to not block transaction update
                    \Illuminate\Support\Facades\Log::error('WhatsApp Error: ' . $e->getMessage());
                }
            }
            
            return response()->json($transaction);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage(), 'file' => $e->getFile(), 'line' => $e->getLine()], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Transaction $transaction)
    {
        try {
            $transaction->delete();
            return response()->noContent();
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Terjadi kesalahan saat menghapus transaksi'], 500);
        }
    }
}
