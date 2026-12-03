import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Document, WithId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';

function formatUser(user: WithId<Document>) {
  const fullName =
    user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : (user.fullName as string) || (user.name as string) || '';

  return {
    _id: user._id,
    name: fullName,
    firstName: (user.firstName as string) || '',
    lastName: (user.lastName as string) || '',
    fullName,
    email: (user.email as string) || '',
    role: (user.role as string) || 'patient',
    createdAt: user.createdAt || new Date().toISOString(),
  };
}

// GET /api/user?email=... (owner or admin) or /api/user (admin only)
export async function GET(request: NextRequest) {
  try {
    const auth = requireAuth(request);
    if (auth.error) return auth.error;

    const emailParam = request.nextUrl.searchParams.get('email')?.trim().toLowerCase();
    const { db } = await connectToDatabase();

    if (emailParam) {
      if (auth.user.email.toLowerCase() !== emailParam && auth.user.role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      const user = await db
        .collection('users')
        .findOne({ email: emailParam }, { projection: { password: 0 } });

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
      return NextResponse.json(formatUser(user));
    }

    if (auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const users = await db
      .collection('users')
      .find({}, { projection: { password: 0 } })
      .toArray();

    return NextResponse.json(users.map(formatUser));
  } catch (error: unknown) {
    console.error('GET /api/user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/user (admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = requireAuth(request, ['admin']);
    if (auth.error) return auth.error;

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : name.split(' ')[0] || '';
    const lastName =
      typeof body.lastName === 'string'
        ? body.lastName.trim()
        : name.split(' ').slice(1).join(' ') || '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'patient';

    if ((!name && !firstName) || !email || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!['patient', 'doctor', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existingUser = await db.collection('users').findOne({ email, role });
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const fullName = name || `${firstName} ${lastName}`.trim();

    const result = await db.collection('users').insertOne({
      firstName,
      lastName,
      fullName,
      email,
      password: hashedPassword,
      role,
      createdAt: new Date(),
    });

    return NextResponse.json(
      { message: 'User added successfully', id: result.insertedId },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('POST /api/user error:', error);
    return NextResponse.json({ error: 'Failed to add user' }, { status: 500 });
  }
}

// DELETE /api/user?email=... (admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = requireAuth(request, ['admin']);
    if (auth.error) return auth.error;

    const email = new URL(request.url).searchParams.get('email')?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const result = await db.collection('users').deleteOne({ email });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'User deleted successfully' }, { status: 200 });
  } catch (error: unknown) {
    console.error('DELETE /api/user error:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}