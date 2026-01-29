<?php

namespace App\Http\Controllers;

use App\Models\ReceiptSetting;
use App\Models\Branch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ReceiptSettingController extends Controller
{
    public function show($branchId)
    {
        $setting = ReceiptSetting::where('branch_id', $branchId)->first();
        if (!$setting) {
             // Return defaults if not found
             // Try to find ANY setting to copy branding from if possible, or just defaults
             $defaultBranding = ReceiptSetting::first(); 
             
             return response()->json([
                'branch_id' => $branchId,
                'laundry_name' => $defaultBranding ? $defaultBranding->laundry_name : 'Laundry App',
                'laundry_address' => $defaultBranding ? $defaultBranding->laundry_address : '-',
                'laundry_phone' => $defaultBranding ? $defaultBranding->laundry_phone : '-',
                'header' => 'Selamat Datang',
                'footer' => 'Terima Kasih',
                'width' => 58,
                'logo_path' => $defaultBranding ? $defaultBranding->logo_path : null,
                'show_logo' => false,
                'show_branch_name' => true,
             ]);
        }
        return response()->json($setting);
    }

    public function update(Request $request)
    {
        $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'laundry_name' => 'nullable|string',
            'width' => 'required|in:58,80',
        ]);

        $setting = ReceiptSetting::firstOrNew(['branch_id' => $request->branch_id]);
        
        // If new setting, inherit global branding from any existing setting
        if (!$setting->exists) {
            $global = ReceiptSetting::first();
            if ($global) {
                $setting->laundry_name = $global->laundry_name;
                $setting->logo_path = $global->logo_path;
                $setting->show_logo = $global->show_logo;
            }
        }

        // Only Owner can update Branding (Name & Logo) - And it applies GLOBALLY
        if ($request->user()->hasRole('Owner')) {
            $setting->laundry_name = $request->laundry_name;
            $setting->show_logo = $request->boolean('show_logo');
            
            if ($request->hasFile('logo')) {
                $path = $request->file('logo')->store('logos', 'public');
                $setting->logo_path = 'storage/' . $path;
            }

            // Propagate branding to ALL other branches
            $globalUpdates = [
                'laundry_name' => $setting->laundry_name,
                'show_logo' => $setting->show_logo,
            ];
            
            if ($setting->logo_path) {
                $globalUpdates['logo_path'] = $setting->logo_path;
            }
            
            // Bulk update existing settings for other branches
            ReceiptSetting::where('id', '!=', $setting->id)->update($globalUpdates);
        }
        
        $setting->laundry_address = $request->laundry_address;
        $setting->laundry_phone = $request->laundry_phone;
        $setting->header = $request->header;
        $setting->footer = $request->footer;
        $setting->width = $request->width;
        $setting->show_branch_name = $request->boolean('show_branch_name');

        $setting->whatsapp_token = $request->whatsapp_token;
        $setting->whatsapp_enabled = $request->boolean('whatsapp_enabled');
        $setting->whatsapp_template = $request->whatsapp_template;

        $setting->save();

        return response()->json($setting);
    }

    public function getBranding()
    {
        // Public endpoint to get general branding (e.g. from the first active setting or a 'main' branch)
        // For simplicity, grab the first one or default.
        $setting = ReceiptSetting::first();

        return response()->json([
            'laundry_name' => $setting ? $setting->laundry_name : 'Laundry App',
            'logo_path' => $setting ? $setting->logo_path : null,
        ]);
    }
}
