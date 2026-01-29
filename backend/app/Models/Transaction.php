<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Transaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'customer_id',
        'branch_id',
        'user_id',
        'service_type_id',
        'weight',
        'quantity',
        'status',
        'total_price',
        'notes',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function serviceType()
    {
        return $this->belongsTo(ServiceType::class);
    }

    public function details()
    {
        return $this->hasMany(TransactionDetail::class);
    }
}
