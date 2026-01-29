<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('receipt_settings', function (Blueprint $table) {
            $table->string('whatsapp_token')->nullable();
            $table->boolean('whatsapp_enabled')->default(false);
            $table->text('whatsapp_template')->nullable()->default('Halo {name}, laundry Anda dengan nota {invoice} sudah Siap. Total Rp {total}. Terima kasih.');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('receipt_settings', function (Blueprint $table) {
            $table->dropColumn(['whatsapp_token', 'whatsapp_enabled', 'whatsapp_template']);
        });
    }
};
