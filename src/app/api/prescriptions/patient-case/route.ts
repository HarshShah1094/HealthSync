import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../../utils/jwt';
import { escapeRegex } from '../../utils/regex';

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const requestedName = searchParams.get('name')?.trim() || '';
    const age = searchParams.get('age')?.trim();
    const bloodGroup = searchParams.get('bloodGroup')?.trim();

    const patientName =
      auth.user.role === 'patient' ? (auth.user.name || requestedName).trim() : requestedName;

    if (!patientName) {
      return NextResponse.json({ error: 'Patient name is required' }, { status: 400 });
    }

    if (
      auth.user.role === 'patient' &&
      requestedName &&
      auth.user.name &&
      requestedName.toLowerCase() !== auth.user.name.trim().toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { db } = await connectToDatabase();
    const query: Record<string, unknown> = {
      patientName: { $regex: `^${escapeRegex(patientName)}$`, $options: 'i' },
    };
    if (age) query.age = age;
    if (bloodGroup) query.bloodGroup = bloodGroup;

    const patientPrescription = await db
      .collection('prescriptions')
      .find(query)
      .sort({ createdAt: -1 })
      .limit(1)
      .toArray();

    if (patientPrescription.length > 0) {
      return NextResponse.json({
        caseNumber: patientPrescription[0].caseNumber,
        exists: true,
        patientDetails: {
          name: patientPrescription[0].patientName,
          age: patientPrescription[0].age,
          bloodGroup: patientPrescription[0].bloodGroup,
        },
      });
    }

    return NextResponse.json({ caseNumber: null, exists: false });
  } catch (error: unknown) {
    console.error('Error checking patient case:', error);
    return NextResponse.json({ error: 'Failed to check patient case' }, { status: 500 });
  }
}