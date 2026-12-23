<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Order matters: the Syll seeder links to a person in the Mbacké tree.
        $this->call([FamilyTreeSeeder::class, SyllFamilySeeder::class]);
    }
}
