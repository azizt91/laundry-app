<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class ReceiptSetting extends Model
{
    use HasFactory;

    protected $guarded = [];

    protected $casts = [
        'width' => 'integer',
        'show_logo' => 'boolean',
        'show_branch_name' => 'boolean',
        'whatsapp_enabled' => 'boolean',
    ];

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }
}
