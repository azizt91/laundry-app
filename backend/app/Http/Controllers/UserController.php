<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with('roles', 'branch');
        
        $currentUser = $request->user();
        if ($currentUser->hasRole('Branch Admin')) {
            $query->where('branch_id', $currentUser->branch_id);
            // Optional: Hide Owner/Branch Admin from list if desired, but seeing themselves is usually OK.
        } elseif ($request->branch_id) {
            $query->where('branch_id', $request->branch_id);
        }

        return $query->latest()->get()->map(function ($user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->roles->first()?->name ?? '',
                'branch_id' => $user->branch_id,
                'branch' => $user->branch,
                'menu_permissions' => $user->menu_permissions ?? [],
            ];
        });
    }

    public function store(Request $request)
    {
        $currentUser = $request->user();

        $rules = [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:6',
            'menu_permissions' => 'nullable|array'
        ];

        // Owner can choose role and branch
        if ($currentUser->hasRole('Owner')) {
            $rules['role'] = 'required|string|exists:roles,name';
            $rules['branch_id'] = 'nullable|exists:branches,id';
        } 
        // Branch Admin inputs for role/branch are ignored/overridden

        $request->validate($rules);

        $data = [
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'menu_permissions' => $request->menu_permissions,
        ];

        if ($currentUser->hasRole('Branch Admin')) {
            // Force Branch Admin to create only Cashiers for their own branch
            $data['branch_id'] = $currentUser->branch_id;
            $role = 'Cashier';
        } else {
            $data['branch_id'] = $request->branch_id;
            $role = $request->role;
        }

        $user = User::create($data);
        $user->assignRole($role);

        return response()->json($user->load('roles', 'branch'), 201);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);
        $currentUser = $request->user();

        // Security Check for Branch Admin
        if ($currentUser->hasRole('Branch Admin')) {
            // Can only edit users in same branch
            if ($user->branch_id !== $currentUser->branch_id) {
                return response()->json(['message' => 'Unauthorized access to this user'], 403);
            }
            // Cannot edit Owner or other Branch Admins (prevent privilege escalation/sabotage)
            if ($user->hasRole('Owner') || ($user->hasRole('Branch Admin') && $user->id !== $currentUser->id)) {
                return response()->json(['message' => 'Cannot edit restricted roles'], 403);
            }
        }

        $rules = [
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', Rule::unique('users')->ignore($user->id)],
            'menu_permissions' => 'nullable|array'
        ];

        if ($currentUser->hasRole('Owner')) {
            $rules['role'] = 'required|string|exists:roles,name';
            $rules['branch_id'] = 'nullable|exists:branches,id';
        }

        $request->validate($rules);

        $data = [
            'name' => $request->name,
            'email' => $request->email,
            'menu_permissions' => $request->menu_permissions,
        ];

        if ($request->filled('password')) {
            $request->validate(['password' => 'string|min:6']);
            $data['password'] = Hash::make($request->password);
        }

        // Apply Branch/Role updates only for Owner
        if ($currentUser->hasRole('Owner')) {
            $data['branch_id'] = $request->branch_id;
            $user->update($data);
            $user->syncRoles([$request->role]);
        } else {
            // Branch Admin updates: only name/email/password/permissions
            // Branch and Role remain unchanged
            $user->update($data);
        }

        return response()->json($user->load('roles', 'branch'));
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        $currentUser = request()->user();
        
        if ($user->id === $currentUser->id) {
            return response()->json(['message' => 'Tidak dapat menghapus diri sendiri'], 403);
        }

        if ($currentUser->hasRole('Branch Admin')) {
            if ($user->branch_id !== $currentUser->branch_id) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }
            // Branch Admin can only delete Cashiers (or users lower than them)
            if ($user->hasRole('Owner') || $user->hasRole('Branch Admin')) {
                return response()->json(['message' => 'Cannot delete Owner or Branch Admin'], 403);
            }
        }

        $user->delete();
        return response()->noContent();
    }
}
