<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('receipt_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('laundry_name')->nullable();
            $table->text('laundry_address')->nullable();
            $table->string('laundry_phone')->nullable();
            $table->text('header')->nullable();
            $table->text('footer')->nullable();
            $table->integer('width')->default(58); // 58 or 80
            $table->string('logo_path')->nullable();
            $table->boolean('show_logo')->default(false);
            $table->boolean('show_branch_name')->default(true);
            $table->timestamps();
            
            $table->unique('branch_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('receipt_settings');
    }
};
