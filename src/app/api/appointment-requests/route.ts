import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';

const VALID_STATUSES = new Set(['pending', 'accepted', 'rejected', 'completed', 'cancelled']);

// GET /api/appointment-requests
export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email')?.trim().toLowerCase();
    const status = searchParams.get('status');

    const { db } = await connectToDatabase();
    const query: Record<string, unknown> = {};

    if (auth.user.role === 'patient') {
      query.requestedBy = auth.user.email.toLowerCase();
    } else if (email) {
      query.requestedBy = email;
    }

    if (status) {
      query.status = status;
    }

    const requests = await db
      .collection('appointmentRequests')
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(requests);
  } catch (error: unknown) {
    console.error('GET /api/appointment-requests error:', error);
    return NextResponse.json({ error: 'Failed to fetch appointment requests' }, { status: 500 });
  }
}

// POST /api/appointment-requests
export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const preferredDate = typeof body.preferredDate === 'string' ? body.preferredDate : '';
    const preferredTime = typeof body.preferredTime === 'string' ? body.preferredTime : '';
    const requestedBy =
      auth.user.role === 'patient'
        ? auth.user.email.toLowerCase()
        : typeof body.requestedBy === 'string'
        ? body.requestedBy.trim().toLowerCase()
        : '';

    if (!patientName || !preferredDate || !preferredTime || !requestedBy) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const doc = {
      patientName,
      patientAge: body.patientAge || null,
      patientGender: body.patientGender || null,
      patientBloodGroup: body.patientBloodGroup || null,
      preferredDate,
      preferredTime,
      notes: body.notes || null,
      requestedBy,
      status: 'pending',
      doctorEmail: body.doctorEmail ? String(body.doctorEmail).trim().toLowerCase() : null,
      doctorName: body.doctorName || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection('appointmentRequests').insertOne(doc);

    return NextResponse.json(
      {
        message: 'Appointment request submitted',
        request: { ...doc, _id: result.insertedId },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('POST /api/appointment-requests error:', error);
    return NextResponse.json({ error: 'Failed to submit appointment request' }, { status: 500 });
  }
}

// PUT /api/appointment-requests (doctor/admin only)
export async function PUT(request: Request) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const requestId = typeof body.requestId === 'string' ? body.requestId : '';
    const status = typeof body.status === 'string' ? body.status : '';

    if (!requestId || !status) {
      return NextResponse.json({ error: 'requestId and status are required' }, { status: 400 });
    }

    if (!ObjectId.isValid(requestId)) {
      return NextResponse.json({ error: 'Invalid requestId' }, { status: 400 });
    }

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const update: Record<string, unknown> = { status, updatedAt: new Date() };
    if (body.doctorName) update.doctorName = body.doctorName;
    if (body.doctorEmail) update.doctorEmail = String(body.doctorEmail).trim().toLowerCase();
    if (body.notes !== undefined) update.notes = body.notes;

    const result = await db
      .collection('appointmentRequests')
      .updateOne({ _id: new ObjectId(requestId) }, { $set: update });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Appointment request updated' });
  } catch (error: unknown) {
    console.error('PUT /api/appointment-requests error:', error);
    return NextResponse.json({ error: 'Failed to update appointment request' }, { status: 500 });
  }
}

// DELETE /api/appointment-requests?id=...
export async function DELETE(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const id = new URL(request.url).searchParams.get('id') || '';
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Valid id is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db.collection('appointmentRequests').findOne({ _id: new ObjectId(id) });

    if (!existing) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (
      auth.user.role === 'patient' &&
      String(existing.requestedBy || '').toLowerCase() !== auth.user.email.toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.collection('appointmentRequests').deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ message: 'Appointment request deleted' });
  } catch (error: unknown) {
    console.error('DELETE /api/appointment-requests error:', error);
    return NextResponse.json({ error: 'Failed to delete appointment request' }, { status: 500 });
  }
}