<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BranchController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\ServiceTypeController;
use App\Http\Controllers\ServicePriceController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReceiptSettingController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ExpenseController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/login', function () {
    return response()->json(['message' => 'Unauthenticated.'], 401);
})->name('login');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [ProfileController::class, 'me']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::get('/branches', [BranchController::class, 'index']);
    Route::get('/branches/{branch}', [BranchController::class, 'show']);
    Route::middleware('role:Owner|Branch Admin')->group(function () {
        Route::post('/branches', [BranchController::class, 'store']);
        Route::put('/branches/{branch}', [BranchController::class, 'update']);
        Route::delete('/branches/{branch}', [BranchController::class, 'destroy']);
    });

    Route::get('/customers', [CustomerController::class, 'index']);
    Route::get('/customers/{customer}', [CustomerController::class, 'show']);
    Route::middleware('role:Owner|Branch Admin|Cashier')->group(function () {
        Route::post('/customers', [CustomerController::class, 'store']);
        Route::put('/customers/{customer}', [CustomerController::class, 'update']);
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy']);
    });

    Route::middleware('role:Owner|Branch Admin')->group(function () {
        // User Management
        Route::apiResource('users', UserController::class);
    });

    Route::get('/service-types', [ServiceTypeController::class, 'index']);
    Route::get('/service-types/{serviceType}', [ServiceTypeController::class, 'show']);
    Route::middleware('role:Owner|Branch Admin')->group(function () {
        Route::post('/service-types', [ServiceTypeController::class, 'store']);
        Route::put('/service-types/{serviceType}', [ServiceTypeController::class, 'update']);
        Route::delete('/service-types/{serviceType}', [ServiceTypeController::class, 'destroy']);
    });

    Route::get('/service-prices', [ServicePriceController::class, 'index']);
    Route::get('/service-prices/{servicePrice}', [ServicePriceController::class, 'show']);
    Route::middleware('role:Owner|Branch Admin')->group(function () {
        Route::post('/service-prices', [ServicePriceController::class, 'store']);
        Route::put('/service-prices/{servicePrice}', [ServicePriceController::class, 'update']);
        Route::delete('/service-prices/{servicePrice}', [ServicePriceController::class, 'destroy']);
    });

    Route::get('/transactions', [TransactionController::class, 'index']);
    Route::get('/transactions/{transaction}', [TransactionController::class, 'show']);
    Route::post('/transactions', [TransactionController::class, 'store']);
    Route::put('/transactions/{transaction}', [TransactionController::class, 'update']);
    Route::post('/transactions/{transaction}/status', [TransactionController::class, 'updateStatus']);
    Route::delete('/transactions/{transaction}', [TransactionController::class, 'destroy']);

    // Expenses
    Route::apiResource('expenses', ExpenseController::class);

    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    Route::get('/dashboard/breakdown-status', [DashboardController::class, 'breakdownStatus']);
    Route::get('/dashboard/breakdown-branch', [DashboardController::class, 'breakdownBranch']);
    Route::get('/dashboard/recent', [DashboardController::class, 'recent']);
    Route::get('/dashboard/revenue-per-day', [DashboardController::class, 'revenuePerDay']);
    Route::get('/dashboard/transactions-per-branch', [DashboardController::class, 'transactionsPerBranch']);

    Route::get('/reports/transactions', [ReportController::class, 'transactions']);
    Route::get('/reports/expenses', [ReportController::class, 'expenses']);
    Route::get('/reports/summary-daily', [ReportController::class, 'summaryDaily']);
    Route::get('/reports/summary-monthly', [ReportController::class, 'summaryMonthly']);
    Route::get('/reports/summary-status', [ReportController::class, 'summaryByStatus']);
    Route::get('/reports/summary-branch', [ReportController::class, 'summaryByBranch']);
    Route::get('/reports/export/csv', [ReportController::class, 'exportCsv']);
    Route::get('/reports/export/xlsx', [ReportController::class, 'exportXlsx']);
    Route::get('/reports/export/pdf', [ReportController::class, 'exportPdf']);
    Route::get('/reports/export/expenses/csv', [ReportController::class, 'exportExpensesCsv']);
    Route::get('/reports/export/expenses/xlsx', [ReportController::class, 'exportExpensesXlsx']);
    Route::get('/reports/export/expenses/pdf', [ReportController::class, 'exportExpensesPdf']);

    // Receipt Settings
    Route::get('/receipt-settings/{branchId}', [ReceiptSettingController::class, 'show']);
    Route::post('/receipt-settings', [ReceiptSettingController::class, 'update']);
});

// Public Branding Route
Route::get('/branding', [ReceiptSettingController::class, 'getBranding']);

// Temporary diagnostic routes
Route::get('/fix-enum', function () {
    try {
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE transactions MODIFY COLUMN status ENUM('received','washing','drying','ironing','ready','picked_up','cancelled') DEFAULT 'received'");
        return response()->json(['message' => 'Status ENUM fixed successfully']);
    } catch (\Throwable $e) {
        return response()->json(['error' => $e->getMessage()], 500);
    }
});
