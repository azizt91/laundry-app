<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Branch;
use App\Models\Customer;
use App\Models\User;
use App\Models\ServiceType;
use App\Models\ServicePrice;
use App\Models\Transaction;
use App\Models\Expense;
use App\Models\ReceiptSetting;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;
use Spatie\Permission\Models\Role;

class DummyDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Setup Roles (Ensure they exist)
        foreach (['Owner', 'Branch Admin', 'Cashier'] as $role) {
            Role::firstOrCreate(['name' => $role]);
        }

        // 2. Setup Branches
        $branchesData = [
            [
                'name' => 'Cabang Pemalang',
                'address' => 'Jl. Jend. Sudirman No. 1, Pemalang',
                'phone' => '081234567890',
            ],
            [
                'name' => 'Cabang Tegal',
                'address' => 'Jl. Gajah Mada No. 10, Tegal',
                'phone' => '081234567891',
            ],
        ];

        $createdBranches = [];
        foreach ($branchesData as $bData) {
            $branch = Branch::firstOrCreate(
                ['name' => $bData['name']],
                ['address' => $bData['address'], 'phone' => $bData['phone']]
            );
            $createdBranches[$branch->name] = $branch;

            // Setup Receipt Setting & WhatsApp Template
            ReceiptSetting::updateOrCreate(
                ['branch_id' => $branch->id],
                [
                    'laundry_name' => 'Laundry ' . $branch->name,
                    'laundry_address' => $branch->address,
                    'laundry_phone' => $branch->phone,
                    'whatsapp_enabled' => true,
                    'whatsapp_template' => "Halo {name}, laundry Anda di {$branch->name} dengan nota {invoice} sudah *SIAP* diambil. Total Rp {total}. Terima kasih!"
                ]
            );
        }

        // 3. Setup Users
        // Owner
        $owner = User::firstOrCreate(
            ['email' => 'owner@laundry.com'],
            [
                'name' => 'Owner',
                'password' => Hash::make('password'),
                // Owner not necessarily tied to a branch, but let's assign null or one if schema requires. 
                // Schema allows nullable branch_id for Owner usually, or assign to first branch.
                // Assuming nullable based on previous context, but let's just leave branch_id null if allowed or assign first.
                // Checking previous UserSeeder, it assigned a branch. Let's assign Pemalang for context, or null if possible.
                // Based on BranchController logic, Owner can see all, so branch_id might not strictly matter or can be null.
                // Let's try null first, if fails (due to database constraint), we fix. 
                // Actually migration 2026_01_25_031900_add_branch_id_to_users_table.php usually makes it nullable or constrained.
                // Let's assign to Pemalang just to be safe as a "home base".
                'branch_id' => $createdBranches['Cabang Pemalang']->id, 
            ]
        );
        $owner->assignRole('Owner');

        // Branch Admins
        $admins = [
            ['name' => 'Admin Pemalang', 'email' => 'admin.pemalang@laundry.com', 'branch' => 'Cabang Pemalang'],
            ['name' => 'Admin Tegal', 'email' => 'admin.tegal@laundry.com', 'branch' => 'Cabang Tegal'],
        ];

        foreach ($admins as $a) {
            $user = User::firstOrCreate(
                ['email' => $a['email']],
                [
                    'name' => $a['name'],
                    'password' => Hash::make('password'),
                    'branch_id' => $createdBranches[$a['branch']]->id,
                ]
            );
            $user->assignRole('Branch Admin');
        }

        // Cashiers
        $cashiers = [
            ['name' => 'Kasir Pemalang', 'email' => 'kasir.pemalang@laundry.com', 'branch' => 'Cabang Pemalang'],
            ['name' => 'Kasir Tegal', 'email' => 'kasir.tegal@laundry.com', 'branch' => 'Cabang Tegal'],
        ];

        foreach ($cashiers as $c) {
            $user = User::firstOrCreate(
                ['email' => $c['email']],
                [
                    'name' => $c['name'],
                    'password' => Hash::make('password'),
                    'branch_id' => $createdBranches[$c['branch']]->id,
                ]
            );
            $user->assignRole('Cashier');
        }

        // 4. Setup Services (Layanan)
        $services = [
            ['name' => 'Cuci Komplit', 'unit' => 'kg', 'price_pemalang' => 6000, 'price_tegal' => 7000],
            ['name' => 'Cuci Kering', 'unit' => 'kg', 'price_pemalang' => 5000, 'price_tegal' => 6000],
            ['name' => 'Setrika Saja', 'unit' => 'kg', 'price_pemalang' => 4000, 'price_tegal' => 5000],
            ['name' => 'Bed Cover', 'unit' => 'item', 'price_pemalang' => 15000, 'price_tegal' => 20000],
            ['name' => 'Boneka Besar', 'unit' => 'item', 'price_pemalang' => 10000, 'price_tegal' => 12000],
        ];

        $serviceTypes = [];
        foreach ($services as $s) {
            $type = ServiceType::firstOrCreate(
                ['name' => $s['name']],
                ['pricing_unit' => $s['unit']]
            );
            $serviceTypes[] = $type;

            // Set Prices for Pemalang
            ServicePrice::updateOrCreate(
                ['branch_id' => $createdBranches['Cabang Pemalang']->id, 'service_type_id' => $type->id],
                ['price_per_unit' => $s['price_pemalang']]
            );

            // Set Prices for Tegal
            ServicePrice::updateOrCreate(
                ['branch_id' => $createdBranches['Cabang Tegal']->id, 'service_type_id' => $type->id],
                ['price_per_unit' => $s['price_tegal']]
            );
        }

        // 5. Setup Customers, Transactions, Expenses per Branch
        foreach ($createdBranches as $branchName => $branch) {
            // Customers
            $customerNames = [
                'Budi Santoso', 'Siti Aminah', 'Rudi Hartono', 'Dewi Sartika', 'Agus Salim',
                'Rina Wati', 'Joko Susilo', 'Maya Sari', 'Eko Prasetyo', 'Indra Gunawan'
            ];
            
            $customers = [];
            foreach ($customerNames as $index => $name) {
                $customers[] = Customer::firstOrCreate(
                    ['name' => $name, 'branch_id' => $branch->id],
                    [
                        'phone' => '081' . rand(10000000, 99999999),
                        'address' => 'Alamat ' . $name . ' di ' . str_replace('Cabang ', '', $branchName)
                    ]
                );
            }

            // Expenses
            $expenseCategories = ['Listrik', 'Air', 'Deterjen', 'Plastik', 'Gaji Karyawan', 'Maintenance Mesin'];
            for ($i = 0; $i < 10; $i++) {
                Expense::create([
                    'branch_id' => $branch->id,
                    'category' => $expenseCategories[array_rand($expenseCategories)],
                    'description' => 'Pengeluaran operasional ' . ($i + 1),
                    'amount' => rand(50000, 500000),
                    'expense_date' => Carbon::now()->subDays(rand(0, 30)),
                    'created_by' => User::where('branch_id', $branch->id)->whereHas('roles', fn($q) => $q->where('name', 'Branch Admin'))->first()->id ?? 1
                ]);
            }

            // Transactions (History)
            $statuses = ['received', 'washing', 'drying', 'ironing', 'ready', 'picked_up'];
            for ($i = 0; $i < 20; $i++) {
                $cust = $customers[array_rand($customers)];
                $svc = $serviceTypes[array_rand($serviceTypes)];
                $price = ServicePrice::where('branch_id', $branch->id)->where('service_type_id', $svc->id)->first()->price_per_unit;
                
                $qty = $svc->pricing_unit === 'kg' ? rand(1, 10) : rand(1, 5);
                $total = $qty * $price;
                $createdAt = Carbon::now()->subDays(rand(0, 30))->subHours(rand(0, 23));
                
                // Random status
                $status = $statuses[array_rand($statuses)];
                
                Transaction::create([
                    'branch_id' => $branch->id,
                    'customer_id' => $cust->id,
                    'service_type_id' => $svc->id,
                    'user_id' => User::where('branch_id', $branch->id)->whereHas('roles', fn($q) => $q->where('name', 'Cashier'))->first()->id ?? 1,
                    'code' => 'TRX-' . strtoupper(substr($branchName, 7, 3)) . '-' . rand(1000, 9999),
                    'weight' => $svc->pricing_unit === 'kg' ? $qty : 0,
                    'quantity' => $svc->pricing_unit === 'item' ? $qty : 0,
                    'price_per_unit' => $price,
                    'total_price' => $total,
                    'status' => $status,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt, // simplified
                ]);
            }
        }
    }
}
