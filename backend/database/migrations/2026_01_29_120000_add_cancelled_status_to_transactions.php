<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement("ALTER TABLE transactions MODIFY COLUMN status ENUM('received','washing','drying','ironing','ready','picked_up','cancelled') DEFAULT 'received'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Warning: changing back will truncate 'cancelled' values if any exist
        DB::statement("ALTER TABLE transactions MODIFY COLUMN status ENUM('received','washing','drying','ironing','ready','picked_up') DEFAULT 'received'");
    }
};
