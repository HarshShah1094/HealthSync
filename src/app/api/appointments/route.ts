import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';
import { escapeRegex } from '../utils/regex';

const VALID_STATUSES = new Set(['pending', 'accepted', 'rejected', 'completed', 'cancelled']);

function getUtcDayRange(date: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
  return { start, end };
}

// GET /api/appointments
export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email')?.trim().toLowerCase();
    const role = searchParams.get('role');
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const { db } = await connectToDatabase();
    const query: Record<string, unknown> = {};

    if (auth.user.role === 'patient') {
      query.patientEmail = auth.user.email.toLowerCase();
    } else if (email) {
      query[role === 'doctor' ? 'doctorEmail' : 'patientEmail'] = email;
    }

    if (status) {
      query.status = status;
    }

    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' };
      query.$or = [{ patientName: regex }, { doctorName: regex }, { reason: regex }];
    }

    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {};
      if (startDate) {
        const parsedStart = new Date(startDate);
        if (isNaN(parsedStart.getTime())) {
          return NextResponse.json({ error: 'Invalid startDate' }, { status: 400 });
        }
        dateFilter.$gte = parsedStart;
      }
      if (endDate) {
        const parsedEnd = new Date(endDate);
        if (isNaN(parsedEnd.getTime())) {
          return NextResponse.json({ error: 'Invalid endDate' }, { status: 400 });
        }
        dateFilter.$lte = parsedEnd;
      }
      query.date = dateFilter;
    }

    const appointments = await db
      .collection('appointments')
      .find(query)
      .sort({ date: -1, time: 1 })
      .toArray();

    return NextResponse.json(appointments);
  } catch (error: unknown) {
    console.error('GET /api/appointments error:', error);
    return NextResponse.json({ error: 'Failed to fetch appointments' }, { status: 500 });
  }
}

// POST /api/appointments
export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const patientEmail =
      auth.user.role === 'patient'
        ? auth.user.email.toLowerCase()
        : typeof body.patientEmail === 'string'
        ? body.patientEmail.trim().toLowerCase()
        : '';
    const doctorEmail = typeof body.doctorEmail === 'string' ? body.doctorEmail.trim().toLowerCase() : '';
    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const doctorName = typeof body.doctorName === 'string' ? body.doctorName.trim() : '';
    const dateInput = typeof body.date === 'string' ? body.date : '';
    const time = typeof body.time === 'string' ? body.time.trim() : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

    if (!patientEmail || !doctorEmail || !dateInput || !time) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const parsedDate = new Date(dateInput);
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const { start, end } = getUtcDayRange(parsedDate);

    const existingAppointment = await db.collection('appointments').findOne({
      doctorEmail,
      date: { $gte: start, $lte: end },
      time,
      status: { $in: ['pending', 'accepted'] },
    });

    if (existingAppointment) {
      return NextResponse.json({ error: 'Time slot is already booked' }, { status: 409 });
    }

    const appointment = {
      patientEmail,
      doctorEmail,
      patientName,
      doctorName,
      date: parsedDate,
      time,
      reason,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection('appointments').insertOne(appointment);

    return NextResponse.json(
      {
        message: 'Appointment created successfully',
        appointment: { ...appointment, _id: result.insertedId },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('POST /api/appointments error:', error);
    return NextResponse.json({ error: 'Failed to create appointment' }, { status: 500 });
  }
}

// PUT /api/appointments - Update appointment status (doctor/admin only)
export async function PUT(request: Request) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const appointmentId = typeof body.appointmentId === 'string' ? body.appointmentId : '';
    const status = typeof body.status === 'string' ? body.status : '';
    const notes = typeof body.notes === 'string' ? body.notes : undefined;

    if (!appointmentId || !status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!ObjectId.isValid(appointmentId)) {
      return NextResponse.json({ error: 'Invalid appointment ID' }, { status: 400 });
    }

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const updateData: Record<string, unknown> = { status, updatedAt: new Date() };
    if (notes !== undefined) updateData.notes = notes;

    const result = await db
      .collection('appointments')
      .updateOne({ _id: new ObjectId(appointmentId) }, { $set: updateData });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Appointment updated successfully' });
  } catch (error: unknown) {
    console.error('PUT /api/appointments error:', error);
    return NextResponse.json({ error: 'Failed to update appointment' }, { status: 500 });
  }
}

// DELETE /api/appointments?id=... - Cancel an appointment
export async function DELETE(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const appointmentId = new URL(request.url).searchParams.get('id') || '';
    if (!appointmentId || !ObjectId.isValid(appointmentId)) {
      return NextResponse.json({ error: 'Valid Appointment ID is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db
      .collection('appointments')
      .findOne({ _id: new ObjectId(appointmentId) });

    if (!existing) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    if (
      auth.user.role === 'patient' &&
      String(existing.patientEmail || '').toLowerCase() !== auth.user.email.toLowerCase()
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.collection('appointments').updateOne(
      { _id: new ObjectId(appointmentId) },
      { $set: { status: 'cancelled', updatedAt: new Date() } }
    );

    return NextResponse.json({ message: 'Appointment cancelled successfully' });
  } catch (error: unknown) {
    console.error('DELETE /api/appointments error:', error);
    return NextResponse.json({ error: 'Failed to cancel appointment' }, { status: 500 });
  }
}