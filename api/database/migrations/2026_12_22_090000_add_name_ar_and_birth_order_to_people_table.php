<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Both nullable, so the previous release keeps working against this schema
     * (deploy rollbacks restore code, never schema — see docs/deploy-api.md).
     */
    public function up(): void
    {
        Schema::table('people', function (Blueprint $table) {
            // Full name as the family writes it in Arabic script, title included
            // (سرين / شرج / شخن…). Typed by hand, never transliterated.
            $table->string('name_ar')->nullable()->after('last_name');
            // Rank among siblings — birth dates are often unknown.
            $table->unsignedSmallInteger('birth_order')->nullable()->after('gender');
        });
    }

    public function down(): void
    {
        Schema::table('people', function (Blueprint $table) {
            $table->dropColumn(['name_ar', 'birth_order']);
        });
    }
};
