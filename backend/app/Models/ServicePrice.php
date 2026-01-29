<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class ServicePrice extends Model
{
    use HasFactory;

    protected $fillable = [
        'branch_id',
        'service_type_id',
        'price_per_unit',
    ];

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function serviceType()
    {
        return $this->belongsTo(ServiceType::class);
    }
}
