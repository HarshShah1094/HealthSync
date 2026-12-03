import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongodb';
import { signJwt } from '../utils/jwt';

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';

    if (!email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    let db;
    try {
      ({ db } = await connectToDatabase());
    } catch (error: unknown) {
      console.error('MongoDB connection error during sign-in:', error);
      return NextResponse.json(
        { error: 'Database connection error. Please try again.' },
        { status: 503 }
      );
    }

    const user = await db.collection('users').findOne({ email, role });
    if (!user || typeof user.password !== 'string' || !user.password.startsWith('$2')) {
      return NextResponse.json({ error: 'Invalid email, password, or role' }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email, password, or role' }, { status: 401 });
    }

    const fullName =
      user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : user.fullName || user.name || '';

    const { token, maxAge } = signJwt({
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: fullName,
    });

    const res = NextResponse.json(
      {
        message: 'Sign in successful',
        name: fullName,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        fullName,
        email: user.email,
        role: user.role,
      },
      { status: 200 }
    );

    res.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge,
    });

    return res;
  } catch (error: unknown) {
    console.error('Sign-in error:', error);
    return NextResponse.json({ error: 'Internal server error during sign-in' }, { status: 500 });
  }
}