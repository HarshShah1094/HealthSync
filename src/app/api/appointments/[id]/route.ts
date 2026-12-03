import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../../utils/jwt';

const VALID_STATUSES = new Set(['pending', 'accepted', 'rejected', 'completed', 'cancelled']);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid appointment ID' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const appointment = await db.collection('appointments').findOne({ _id: new ObjectId(id) });

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    if (
      auth.user.role === 'patient' &&
      String(appointment.patientEmail || '').toLowerCase() !== auth.user.email.toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(appointment);
  } catch (error: unknown) {
    console.error('GET /api/appointments/[id] error:', error);
    return NextResponse.json({ error: 'Failed to fetch appointment' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid appointment ID' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db.collection('appointments').findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    const body = await request.json();
    const status = typeof body.status === 'string' ? body.status : undefined;
    const notes = typeof body.notes === 'string' ? body.notes : undefined;
    const dateInput = typeof body.date === 'string' ? body.date : undefined;
    const time = typeof body.time === 'string' ? body.time.trim() : undefined;

    if (auth.user.role === 'patient') {
      if (String(existing.patientEmail || '').toLowerCase() !== auth.user.email.toLowerCase()) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (status && status !== 'cancelled') {
        return NextResponse.json({ error: 'Patients can only cancel appointments' }, { status: 403 });
      }
    }

    if (status && !VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    let parsedDate: Date | undefined;
    if (dateInput) {
      parsedDate = new Date(dateInput);
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
      }
    }

    const targetDate = parsedDate || (existing.date as Date);
    const targetTime = time || (existing.time as string);

    if ((dateInput || time) && existing.doctorEmail) {
      const dayStart = new Date(
        Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 0, 0, 0, 0)
      );
      const dayEnd = new Date(
        Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 23, 59, 59, 999)
      );

      const conflict = await db.collection('appointments').findOne({
        _id: { $ne: new ObjectId(id) },
        doctorEmail: existing.doctorEmail,
        date: { $gte: dayStart, $lte: dayEnd },
        time: targetTime,
        status: { $in: ['pending', 'accepted'] },
      });

      if (conflict) {
        return NextResponse.json({ error: 'Time slot is already booked' }, { status: 409 });
      }
    }

    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (status) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes;
    if (parsedDate) updateData.date = parsedDate;
    if (time) updateData.time = time;

    await db.collection('appointments').updateOne({ _id: new ObjectId(id) }, { $set: updateData });

    return NextResponse.json({ message: 'Appointment updated successfully' });
  } catch (error: unknown) {
    console.error('PUT /api/appointments/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update appointment' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid appointment ID' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db.collection('appointments').findOne({ _id: new ObjectId(id) });

    if (!existing) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    if (
      auth.user.role === 'patient' &&
      String(existing.patientEmail || '').toLowerCase() !== auth.user.email.toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.collection('appointments').deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ message: 'Appointment deleted successfully' });
  } catch (error: unknown) {
    console.error('DELETE /api/appointments/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete appointment' }, { status: 500 });
  }
}