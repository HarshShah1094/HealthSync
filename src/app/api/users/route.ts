import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Document, WithId } from 'mongodb';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';

const VALID_ROLES = new Set(['patient', 'doctor', 'admin']);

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

// GET /api/users - list all users (admin only)
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, ['admin']);
  if (auth.error) return auth.error;

  try {
    const { db } = await connectToDatabase();
    const users = await db
      .collection('users')
      .find({}, { projection: { password: 0 } })
      .toArray();

    return NextResponse.json(users.map(formatUser));
  } catch (error: unknown) {
    console.error('GET /api/users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

// POST /api/users - create user (admin only)
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, ['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : name;
    const firstName =
      typeof body.firstName === 'string'
        ? body.firstName.trim()
        : fullName.split(' ')[0] || '';
    const lastName =
      typeof body.lastName === 'string'
        ? body.lastName.trim()
        : fullName.split(' ').slice(1).join(' ') || '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' && body.password ? body.password : 'ChangeMe123!';
    const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'patient';

    if ((!fullName && !firstName) || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
    }

    if (!VALID_ROLES.has(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const existing = await db.collection('users').findOne({ email, role });
    if (existing) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.collection('users').insertOne({
      firstName,
      lastName,
      fullName: fullName || `${firstName} ${lastName}`.trim(),
      email,
      password: hashedPassword,
      role,
      createdAt: new Date(),
    });

    return NextResponse.json(
      { message: 'User created successfully', id: result.insertedId },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('POST /api/users error:', error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}

// PUT /api/users - update user by email (admin only)
export async function PUT(request: NextRequest) {
  const auth = requireAuth(request, ['admin']);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (name) {
      update.fullName = name;
      update.firstName = name.split(' ')[0] || '';
      update.lastName = name.split(' ').slice(1).join(' ') || '';
    }
    if (role) {
      if (!VALID_ROLES.has(role)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      update.role = role;
    }
    if (password) {
      update.password = await bcrypt.hash(password, 10);
    }

    const { db } = await connectToDatabase();
    const result = await db.collection('users').updateOne({ email }, { $set: update });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'User updated successfully' });
  } catch (error: unknown) {
    console.error('PUT /api/users error:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

// DELETE /api/users?email=... (admin only)
export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request, ['admin']);
  if (auth.error) return auth.error;

  try {
    const email = request.nextUrl.searchParams.get('email')?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const result = await db.collection('users').deleteOne({ email });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (error: unknown) {
    console.error('DELETE /api/users error:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}