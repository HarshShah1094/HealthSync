import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';
import { escapeRegex } from '../utils/regex';

export async function GET(request: NextRequest) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const search = (request.nextUrl.searchParams.get('search') || '').trim();
    const { db } = await connectToDatabase();

    const query = search
      ? {
          $or: [
            { name: { $regex: escapeRegex(search), $options: 'i' } },
            { patientName: { $regex: escapeRegex(search), $options: 'i' } },
            { caseNumber: { $regex: escapeRegex(search), $options: 'i' } },
          ],
        }
      : {};

    const patients = await db
      .collection('patients')
      .find(query)
      .project({
        _id: 0,
        id: '$_id',
        name: { $ifNull: ['$name', '$patientName'] },
        age: 1,
        gender: 1,
        bloodGroup: 1,
        caseNumber: 1,
        diagnoses: 1,
        treatments: 1,
        allergies: 1,
        labs: 1,
        prescriptions: 1,
      })
      .toArray();

    return NextResponse.json(patients);
  } catch (error: unknown) {
    console.error('Error fetching patients:', error);
    return NextResponse.json({ error: 'Failed to fetch patients' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const age = typeof body.age === 'string' || typeof body.age === 'number' ? String(body.age).trim() : '';
    const gender = typeof body.gender === 'string' ? body.gender.trim() : '';
    const bloodGroup = typeof body.bloodGroup === 'string' ? body.bloodGroup.trim() : '';

    if (!name) {
      return NextResponse.json({ error: 'Patient name is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const doc = {
      name,
      patientName: name,
      age,
      gender,
      bloodGroup,
      diagnoses: [],
      treatments: [],
      allergies: [],
      prescriptions: [],
      createdAt: new Date(),
    };

    const result = await db.collection('patients').insertOne(doc);
    return NextResponse.json(
      { message: 'Patient added successfully', id: result.insertedId, patient: doc },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Error adding patient:', error);
    return NextResponse.json({ error: 'Failed to add patient' }, { status: 500 });
  }
}