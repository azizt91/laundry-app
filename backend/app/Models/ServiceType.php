<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class ServiceType extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'pricing_unit',
    ];

    public function prices()
    {
        return $this->hasMany(ServicePrice::class);
    }
}
