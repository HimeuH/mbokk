<?php

use App\Support\PhoneNumber;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

// Rewrites numbers saved before requests normalized them. Data only: the
// previous release keeps working with it.
return new class extends Migration
{
    public function up(): void
    {
        foreach (DB::table('users')->get(['id', 'phone']) as $user) {
            $phone = PhoneNumber::normalize($user->phone);

            if ($phone === $user->phone) {
                continue;
            }

            // Two accounts for one number: merging them is a human decision.
            if (DB::table('users')->where('phone', $phone)->exists()) {
                Log::warning('Phone number shared by two accounts, left as it was.', ['user_id' => $user->id]);

                continue;
            }

            DB::table('users')->where('id', $user->id)->update(['phone' => $phone]);
        }

        foreach (DB::table('access_requests')->get(['id', 'phone']) as $request) {
            DB::table('access_requests')->where('id', $request->id)
                ->update(['phone' => PhoneNumber::normalize($request->phone)]);
        }
    }

    public function down(): void
    {
        // The original spelling is not kept.
    }
};
