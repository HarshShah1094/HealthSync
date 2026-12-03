import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongodb';
import { signJwt } from '../utils/jwt';

const ALLOWED_SIGNUP_ROLES = new Set(['patient', 'doctor']);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';

    if (!firstName || !lastName || !email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!ALLOWED_SIGNUP_ROLES.has(role)) {
      return NextResponse.json({ error: 'Invalid role for signup' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const { db } = await connectToDatabase();

    const existingUser = await db.collection('users').findOne({ email, role });
    if (existingUser) {
      return NextResponse.json(
        { error: `User with email ${email} and role ${role} already exists` },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const fullName = `${firstName} ${lastName}`;

    const newUser = {
      firstName,
      lastName,
      fullName,
      email,
      password: hashedPassword,
      role,
      createdAt: new Date(),
    };

    const insertResult = await db.collection('users').insertOne(newUser);

    const { token, maxAge } = signJwt({
      userId: String(insertResult.insertedId),
      email,
      role,
      name: fullName,
    });

    const res = NextResponse.json(
      {
        message: 'User registered successfully',
        name: fullName,
        email,
        role,
      },
      { status: 201 }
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
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error during signup' }, { status: 500 });
  }
}