import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';

export async function GET(req: Request) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const patientEmailParam = searchParams.get('patientEmail')?.trim().toLowerCase();

    const { db } = await connectToDatabase();

    let query: Record<string, unknown> = {};
    if (auth.user.role === 'patient') {
      query = { patient: auth.user.email.toLowerCase() };
    } else if (patientEmailParam) {
      query = { patient: patientEmailParam };
    }

    const notifications = await db
      .collection('notifications')
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(notifications);
  } catch (error: unknown) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}