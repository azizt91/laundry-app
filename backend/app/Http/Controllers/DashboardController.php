<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Transaction;
use App\Models\Branch;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class DashboardController extends Controller
{
    protected function dateRange(Request $request): array
    {
        $preset = $request->input('range', 'today');
        $start = null; $end = null;
        if ($preset === 'today') {
            $start = Carbon::today(); $end = Carbon::tomorrow();
        } elseif ($preset === 'week') {
            $start = Carbon::today()->startOfWeek(); $end = Carbon::today()->endOfWeek()->addDay();
        } elseif ($preset === 'month') {
            $start = Carbon::today()->startOfMonth(); $end = Carbon::today()->endOfMonth()->addDay();
        } elseif ($preset === 'custom') {
            $start = Carbon::parse($request->input('start'));
            $end = Carbon::parse($request->input('end'))->addDay();
        } else {
            $start = Carbon::today(); $end = Carbon::tomorrow();
        }
        return [$start, $end];
    }

    public function index(Request $request) {
        $start = microtime(true);
        \Illuminate\Support\Facades\Log::info("Dashboard index started");

        $cacheKey = 'dashboard_v1_' . md5(serialize($request->all()) . '_' . $request->user()->id);

        $data = Cache::remember($cacheKey, 300, function () use ($request) {
            $data = [
                'summary' => $this->getSummaryData($request),
                'breakdown_status' => $this->getBreakdownStatusData($request),
                'revenue_per_day' => $this->getRevenuePerDayData($request),
                'transactions_per_branch' => $this->getTransactionsPerBranchData($request),
                'recent' => $this->getRecentData($request),
            ];
            return $data;
        });

        $duration = microtime(true) - $start;
        \Illuminate\Support\Facades\Log::info("Dashboard index finished in {$duration} seconds");

        return response()->json($data);
    }

    protected function getSummaryData(Request $request) {
        [$startDay, $endDay] = [Carbon::today(), Carbon::tomorrow()];
        [$startMonth, $endMonth] = [Carbon::today()->startOfMonth(), Carbon::today()->endOfMonth()->addDay()];

        $dayQ = $this->scopeBranch($request, Transaction::query()->whereBetween('created_at', [$startDay, $endDay]));
        $monthQ = $this->scopeBranch($request, Transaction::query()->whereBetween('created_at', [$startMonth, $endMonth]));

        return [
            'today_count' => (clone $dayQ)->count(),
            'today_revenue' => (clone $dayQ)->sum('total_price'),
            'month_count' => (clone $monthQ)->count(),
            'month_revenue' => (clone $monthQ)->sum('total_price')
        ];
    }

    protected function getBreakdownStatusData(Request $request) {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()->select('status', DB::raw('COUNT(*) as count'))
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('status');
        $this->scopeBranch($request, $query);
        return $query->get();
    }

    protected function getRevenuePerDayData(Request $request) {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('SUM(total_price) as revenue'))
            ->whereBetween('created_at', [$start, $end])
            ->groupBy(DB::raw('DATE(created_at)'))
            ->orderBy('date');
        $this->scopeBranch($request, $query);
        return $query->get();
    }

    protected function getTransactionsPerBranchData(Request $request) {
        [$start, $end] = $this->dateRange($request);
        $query = Transaction::query()
            ->select('branch_id', DB::raw('COUNT(*) as count'))
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('branch_id')
            ->orderBy('count','desc');
        $this->scopeBranch($request, $query);
        $rows = $query->get();
        $branches = Branch::whereIn('id', $rows->pluck('branch_id'))->get()->keyBy('id');
        return $rows->map(fn ($r) => [
            'branch_id' => $r->branch_id,
            'branch_name' => $branches[$r->branch_id]->name ?? 'Unknown',
            'count' => (int) $r->count,
        ]);
    }

    protected function getRecentData(Request $request) {
        $query = Transaction::query()->with(['customer','branch','serviceType'])->orderByDesc('created_at')->limit(10);
        $this->scopeBranch($request, $query);
        return $query->get();
    }

    protected function scopeBranch(Request $request, $query)
    {
        $user = $request->user();
        // If user is restricted (Branch Admin or Cashier) AND has a branch_id, force filter
        if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
            $query->where('branch_id', $user->branch_id);
        } elseif ($request->filled('branch_id')) {
            // Owner can filter manually
            $query->where('branch_id', $request->integer('branch_id'));
        }
        return $query;
    }

    public function summary(Request $request)
    {
        return response()->json($this->getSummaryData($request));
    }

    public function breakdownStatus(Request $request)
    {
        return $this->getBreakdownStatusData($request);
    }

    public function breakdownBranch(Request $request)
    {
        return $this->getTransactionsPerBranchData($request);
    }

    public function recent(Request $request)
    {
        return $this->getRecentData($request);
    }

    public function revenuePerDay(Request $request)
    {
        return $this->getRevenuePerDayData($request);
    }

    public function transactionsPerBranch(Request $request)
    {
        return $this->getTransactionsPerBranchData($request);
    }
}
