<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Expense::with(['branch', 'creator'])->orderByDesc('expense_date');

        if ($user && ($user->hasRole('Branch Admin') || $user->hasRole('Cashier')) && $user->branch_id) {
            $query->where('branch_id', $user->branch_id);
        } elseif ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('expense_date', [$request->start_date, $request->end_date]);
        }

        return $query->paginate($request->per_page ?? 15);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        
        $rules = [
            'category' => 'required|string|max:255',
            'description' => 'nullable|string',
            'amount' => 'required|numeric|min:0',
            'expense_date' => 'required|date',
        ];

        // If user is owner/super admin, branch_id is required
        if (!$user->branch_id) {
            $rules['branch_id'] = 'required|exists:branches,id';
        }

        $validated = $request->validate($rules);

        // Auto assign branch_id for branch users
        if ($user->branch_id) {
            $validated['branch_id'] = $user->branch_id;
        }

        $validated['created_by'] = $user->id;

        $expense = Expense::create($validated);

        return response()->json($expense, 201);
    }

    public function update(Request $request, Expense $expense)
    {
        $user = $request->user();

        // Check authorization
        $userBranchId = $user->branch_id;
        $expenseBranchId = $expense->branch_id;

        // \Illuminate\Support\Facades\Log::info("Expense Update Check: User $user->id (Branch $userBranchId) vs Expense $expense->id (Branch $expenseBranchId)");

        if (!is_null($userBranchId) && $expenseBranchId != $userBranchId) {
            return response()->json([
                'message' => 'Unauthorized',
                'debug' => "User Branch: $userBranchId, Expense Branch: $expenseBranchId"
            ], 403);
        }

        $validated = $request->validate([
            'category' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'amount' => 'sometimes|numeric|min:0',
            'expense_date' => 'sometimes|date',
            'branch_id' => 'sometimes|exists:branches,id' // Only owner can change branch
        ]);

        // Prevent branch admin from changing branch_id
        if ($user->branch_id) {
            unset($validated['branch_id']);
        }

        $expense->update($validated);

        return response()->json($expense);
    }

    public function destroy(Expense $expense)
    {
        $user = Auth::user();

        $userBranchId = $user->branch_id;
        $expenseBranchId = $expense->branch_id;

        // \Illuminate\Support\Facades\Log::info("Expense Destroy Check: User $user->id (Branch $userBranchId) vs Expense $expense->id (Branch $expenseBranchId)");

        if (!is_null($userBranchId) && $expenseBranchId != $userBranchId) {
            return response()->json([
                'message' => 'Unauthorized',
                'debug' => "User Branch: $userBranchId, Expense Branch: $expenseBranchId"
            ], 403);
        }

        $expense->delete();

        return response()->noContent();
    }
}
