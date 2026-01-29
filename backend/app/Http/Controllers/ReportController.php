<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Transaction;
use App\Models\Branch;
use App\Models\ServiceType;
use App\Models\Expense;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;

class ReportController extends Controller
{
    protected function dateRange(Request $request): array
    {
        $start = $request->input('start');
        $end = $request->input('end');
        if (! $start || ! $end) {
            $start = Carbon::today()->startOfMonth()->toDateString();
            $end = Carbon::today()->endOfMonth()->toDateString();
        }
        return [Carbon::parse($start), Carbon::parse($end)->addDay()];
    }

    protected function scopeBranch(Request $request, $query)
    {
        $user = $request->user();
        // Check for Branch Admin OR Cashier
        if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
            $query->where('branch_id', $user->branch_id);
        } elseif ($request->filled('branch_id')) {
            $query->where('branch_id', $request->integer('branch_id'));
        }
        return $query;
    }

    protected function baseQuery(Request $request)
    {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()->with(['customer','branch','serviceType'])
            ->whereBetween('created_at', [$start, $end]);
        $this->scopeBranch($request, $query);
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }
        if ($request->filled('q')) {
            $q = '%'.$request->input('q').'%';
            $query->where(function ($w) use ($q) {
                $w->where('code', 'like', $q)->orWhereHas('customer', fn ($cq) => $cq->where('name','like',$q));
            });
        }
        return $query;
    }

    protected function expensesQuery(Request $request)
    {
        [$start, $end] = $this->dateRange($request);
        $query = Expense::query()->with(['branch', 'creator'])
            ->whereBetween('expense_date', [$start, $end]); // Expenses use expense_date, not created_at usually, but let's check model
        
        // Re-using scopeBranch logic but need to be careful as Expense model uses branch_id too
        $this->scopeBranch($request, $query);

        if ($request->filled('q')) {
            $q = '%'.$request->input('q').'%';
            $query->where(function ($w) use ($q) {
                $w->where('category', 'like', $q)
                  ->orWhere('description', 'like', $q);
            });
        }
        return $query;
    }

    public function transactions(Request $request)
    {
        $query = $this->baseQuery($request);
        $sort = $request->input('sort','created_at');
        $dir = $request->input('dir','desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $dir);
        return $query->paginate(20);
    }

    public function expenses(Request $request)
    {
        $query = $this->expensesQuery($request);
        $sort = $request->input('sort','expense_date');
        $dir = $request->input('dir','desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $dir);
        return $query->paginate(20);
    }

    public function summaryDaily(Request $request)
    {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()
            ->select(DB::raw('DATE(created_at) as date'),
                DB::raw('COUNT(*) as count'), DB::raw('SUM(total_price) as revenue'))
            ->whereBetween('created_at', [$start, $end])
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date');
        $this->scopeBranch($request, $query);
        return $query->get();
    }

    public function summaryMonthly(Request $request)
    {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()
            ->select(DB::raw('DATE_FORMAT(created_at, \"%Y-%m\") as month'),
                DB::raw('COUNT(*) as count'), DB::raw('SUM(total_price) as revenue'))
            ->whereBetween('created_at', [$start, $end])
            ->groupBy(DB::raw('DATE_FORMAT(created_at, \"%Y-%m\")'))
            ->orderBy('month');
        $this->scopeBranch($request, $query);
        return $query->get();
    }

    public function summaryByStatus(Request $request)
    {
        $query = $this->baseQuery($request)
            ->select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status');
        return $query->get();
    }

    public function summaryByBranch(Request $request)
    {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()
            ->select('branch_id', DB::raw('COUNT(*) as count'), DB::raw('SUM(total_price) as revenue'))
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('branch_id');
        $this->scopeBranch($request, $query);
        $rows = $query->get();
        $branches = Branch::whereIn('id', $rows->pluck('branch_id'))->get()->keyBy('id');
        return $rows->map(fn ($r) => [
            'branch_id' => $r->branch_id,
            'branch_name' => $branches[$r->branch_id]->name ?? 'Unknown',
            'count' => (int) $r->count,
            'revenue' => (float) $r->revenue,
        ]);
    }

    public function exportCsv(Request $request)
    {
        $rows = $this->baseQuery($request)->orderByDesc('created_at')->get();
        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename=\"laporan-transaksi.csv\"',
        ];
        $callback = function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Kode','Tanggal','Pelanggan','Cabang','Layanan','Satuan','Jumlah','Total','Status']);
            foreach ($rows as $t) {
                $unit = $t->serviceType?->pricing_unit === 'kg' ? $t->weight : $t->quantity;
                fputcsv($out, [
                    $t->code,
                    $t->created_at->format('Y-m-d H:i'),
                    $t->customer?->name,
                    $t->branch?->name,
                    $t->serviceType?->name,
                    $t->serviceType?->pricing_unit,
                    $unit,
                    $t->total_price,
                    $t->status,
                ]);
            }
            fclose($out);
        };
        return response()->stream($callback, 200, $headers);
    }

    public function exportXlsx(Request $request)
    {
        $rows = $this->baseQuery($request)->orderByDesc('created_at')->get();
        $export = new class($rows) implements \Maatwebsite\Excel\Concerns\FromArray, \Maatwebsite\Excel\Concerns\WithHeadings {
            public function __construct(private $rows) {}
            public function array(): array {
                return $this->rows->map(function ($t) {
                    $unit = $t->serviceType?->pricing_unit === 'kg' ? $t->weight : $t->quantity;
                    return [
                        $t->code,
                        $t->created_at->format('Y-m-d H:i'),
                        $t->customer?->name,
                        $t->branch?->name,
                        $t->serviceType?->name,
                        $t->serviceType?->pricing_unit,
                        $unit,
                        $t->total_price,
                        $t->status,
                    ];
                })->toArray();
            }
            public function headings(): array {
                return ['Kode','Tanggal','Pelanggan','Cabang','Layanan','Satuan','Jumlah','Total','Status'];
            }
        };
        return Excel::download($export, 'laporan-transaksi.xlsx');
    }

    public function exportPdf(Request $request)
    {
        $rows = $this->baseQuery($request)->orderByDesc('created_at')->get();
        $pdf = Pdf::loadView('reports.transactions', ['rows' => $rows])->setPaper('a4', 'portrait');
        return $pdf->download('laporan-transaksi.pdf');
    }

    // Expense Exports
    public function exportExpensesCsv(Request $request)
    {
        $rows = $this->expensesQuery($request)->orderByDesc('expense_date')->get();
        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="laporan-pengeluaran.csv"',
        ];
        $callback = function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Tanggal','Kategori','Deskripsi','Jumlah','Cabang','Dibuat Oleh']);
            foreach ($rows as $e) {
                fputcsv($out, [
                    $e->expense_date->format('Y-m-d'),
                    $e->category,
                    $e->description,
                    $e->amount,
                    $e->branch?->name,
                    $e->creator?->name,
                ]);
            }
            fclose($out);
        };
        return response()->stream($callback, 200, $headers);
    }

    public function exportExpensesXlsx(Request $request)
    {
        $rows = $this->expensesQuery($request)->orderByDesc('expense_date')->get();
        $export = new class($rows) implements \Maatwebsite\Excel\Concerns\FromArray, \Maatwebsite\Excel\Concerns\WithHeadings {
            public function __construct(private $rows) {}
            public function array(): array {
                return $this->rows->map(function ($e) {
                    return [
                        $e->expense_date->format('Y-m-d'),
                        $e->category,
                        $e->description,
                        $e->amount,
                        $e->branch?->name,
                        $e->creator?->name,
                    ];
                })->toArray();
            }
            public function headings(): array {
                return ['Tanggal','Kategori','Deskripsi','Jumlah','Cabang','Dibuat Oleh'];
            }
        };
        return Excel::download($export, 'laporan-pengeluaran.xlsx');
    }

    public function exportExpensesPdf(Request $request)
    {
        $rows = $this->expensesQuery($request)->orderByDesc('expense_date')->get();
        // reusing transactions view or creating new one? better create new one
        $pdf = Pdf::loadView('reports.expenses', ['rows' => $rows])->setPaper('a4', 'portrait');
        return $pdf->download('laporan-pengeluaran.pdf');
    }
}
