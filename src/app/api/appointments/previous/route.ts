import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../../utils/jwt';

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const emailParam = request.nextUrl.searchParams.get('email')?.trim().toLowerCase();
    const targetEmail =
      auth.user.role === 'patient' ? auth.user.email.toLowerCase() : emailParam;

    if (!targetEmail) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const previousAppointments = await db
      .collection('appointmentRequests')
      .find({ requestedBy: targetEmail })
      .sort({ preferredDate: -1, preferredTime: -1 })
      .limit(5)
      .toArray();

    return NextResponse.json(previousAppointments);
  } catch (error: unknown) {
    console.error('Error fetching previous appointments:', error);
    return NextResponse.json({ error: 'Failed to fetch previous appointments' }, { status: 500 });
  }
}