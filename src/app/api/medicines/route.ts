import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { requireAuth } from '../utils/jwt';

interface MedicineItem {
  name?: string;
  price?: number | string;
  manufacturer_name?: string;
  pack_size_label?: string;
}

let medicines: MedicineItem[] = [];

function loadMedicines() {
  if (medicines.length === 0) {
    const filePath = path.join(process.cwd(), 'public', 'filtered_medicines.json');
    medicines = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as MedicineItem[];
  }
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    loadMedicines();
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    if (!search) return NextResponse.json([]);

    const results = medicines
      .filter((med) => med.name && med.name.toLowerCase().includes(search))
      .slice(0, 20);

    return NextResponse.json(results);
  } catch (error: unknown) {
    console.error('GET /api/medicines error:', error);
    return NextResponse.json({ error: 'Failed to load medicines' }, { status: 500 });
  }
}