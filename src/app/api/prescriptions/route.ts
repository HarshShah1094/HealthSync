import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';
import { escapeRegex } from '../utils/regex';
import { allocateNextCaseNumber } from '../utils/caseNumber';

export async function POST(request: NextRequest) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const age = body.age !== undefined ? String(body.age).trim() : '';
    const gender = typeof body.gender === 'string' ? body.gender.trim() : '';
    const bloodGroup = typeof body.bloodGroup === 'string' ? body.bloodGroup.trim() : '';
    const doctorName = typeof body.doctorName === 'string' ? body.doctorName.trim() : '';
    const date = typeof body.date === 'string' ? body.date : '';
    const disease = typeof body.disease === 'string' ? body.disease.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes : '';
    const requestedCaseNumber = typeof body.caseNumber === 'string' ? body.caseNumber.trim() : '';
    const medicines = Array.isArray(body.medicines) ? body.medicines : [];

    if (!patientName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { db } = await connectToDatabase();

    const existingQuery: Record<string, unknown> = {
      patientName: { $regex: `^${escapeRegex(patientName)}$`, $options: 'i' },
    };
    if (age) existingQuery.age = age;
    if (bloodGroup) existingQuery.bloodGroup = bloodGroup;

    const existingPrescription = await db.collection('prescriptions').findOne(existingQuery);

    let caseNumber: string;
    if (existingPrescription?.caseNumber) {
      caseNumber = String(existingPrescription.caseNumber);
    } else if (/^CASE\d+$/i.test(requestedCaseNumber)) {
      caseNumber = requestedCaseNumber.toUpperCase();
    } else {
      caseNumber = await allocateNextCaseNumber(db);
    }

    const prescriptionData = {
      patientName,
      age,
      gender,
      bloodGroup,
      doctorName,
      date,
      disease,
      notes,
      medicines,
      caseNumber,
      createdAt: body.createdAt ? new Date(body.createdAt) : new Date(),
    };

    const result = await db.collection('prescriptions').insertOne(prescriptionData);

    return NextResponse.json(
      {
        message: 'Prescription uploaded successfully',
        id: result.insertedId,
        caseNumber,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Error uploading prescription:', error);
    return NextResponse.json({ error: 'Failed to upload prescription' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const patientName = request.nextUrl.searchParams.get('patientName')?.trim();
    const { db } = await connectToDatabase();

    const query: Record<string, unknown> = {};
    if (patientName) {
      query.patientName = { $regex: `^${escapeRegex(patientName)}$`, $options: 'i' };
    }

    const prescriptions = await db
      .collection('prescriptions')
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(prescriptions);
  } catch (error: unknown) {
    console.error('Error fetching prescriptions:', error);
    return NextResponse.json({ error: 'Failed to fetch prescriptions' }, { status: 500 });
  }
}