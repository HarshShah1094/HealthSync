import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../../utils/jwt';

const VALID_STATUSES = new Set(['pending', 'accepted', 'rejected', 'completed', 'cancelled']);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { requestId } = await params;
    if (!ObjectId.isValid(requestId)) {
      return NextResponse.json({ error: 'Invalid request ID' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const doc = await db.collection('appointmentRequests').findOne({ _id: new ObjectId(requestId) });

    if (!doc) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (
      auth.user.role === 'patient' &&
      String(doc.requestedBy || '').toLowerCase() !== auth.user.email.toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(doc);
  } catch (error: unknown) {
    console.error('GET /api/appointment-requests/[requestId] error:', error);
    return NextResponse.json({ error: 'Failed to fetch appointment request' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { requestId } = await params;
    if (!ObjectId.isValid(requestId)) {
      return NextResponse.json({ error: 'Invalid request ID' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db.collection('appointmentRequests').findOne({ _id: new ObjectId(requestId) });
    if (!existing) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    const body = await request.json();

    if (auth.user.role === 'patient') {
      if (String(existing.requestedBy || '').toLowerCase() !== auth.user.email.toLowerCase()) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (existing.status !== 'pending') {
        return NextResponse.json({ error: 'Only pending requests can be edited' }, { status: 400 });
      }

      const patientUpdate: Record<string, unknown> = { updatedAt: new Date() };
      if (typeof body.preferredDate === 'string' && body.preferredDate) {
        patientUpdate.preferredDate = body.preferredDate;
      }
      if (typeof body.preferredTime === 'string' && body.preferredTime) {
        patientUpdate.preferredTime = body.preferredTime;
      }
      if (typeof body.notes === 'string') {
        patientUpdate.notes = body.notes;
      }

      await db
        .collection('appointmentRequests')
        .updateOne({ _id: new ObjectId(requestId) }, { $set: patientUpdate });

      return NextResponse.json({ message: 'Appointment request updated' });
    }

    const status = typeof body.status === 'string' ? body.status : '';
    if (!status || !VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Valid status is required' }, { status: 400 });
    }

    const update: Record<string, unknown> = { status, updatedAt: new Date() };
    if (body.doctorName) update.doctorName = body.doctorName;
    if (body.doctorEmail) update.doctorEmail = String(body.doctorEmail).trim().toLowerCase();
    if (body.notes !== undefined) update.notes = body.notes;

    await db
      .collection('appointmentRequests')
      .updateOne({ _id: new ObjectId(requestId) }, { $set: update });

    return NextResponse.json({ message: 'Appointment request updated' });
  } catch (error: unknown) {
    console.error('PUT /api/appointment-requests/[requestId] error:', error);
    return NextResponse.json({ error: 'Failed to update appointment request' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ requestId: string }> }
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { requestId } = await params;
    if (!ObjectId.isValid(requestId)) {
      return NextResponse.json({ error: 'Invalid request ID' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db.collection('appointmentRequests').findOne({ _id: new ObjectId(requestId) });

    if (!existing) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (
      auth.user.role === 'patient' &&
      String(existing.requestedBy || '').toLowerCase() !== auth.user.email.toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.collection('appointmentRequests').deleteOne({ _id: new ObjectId(requestId) });
    return NextResponse.json({ message: 'Appointment request deleted' });
  } catch (error: unknown) {
    console.error('DELETE /api/appointment-requests/[requestId] error:', error);
    return NextResponse.json({ error: 'Failed to delete appointment request' }, { status: 500 });
  }
}