import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../utils/jwt';
import { escapeRegex } from '../utils/regex';

interface AutocompleteUser {
  name: string;
  email: string;
  specialization?: string;
}

export async function GET(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('query') || '').trim();
    const type = searchParams.get('type');

    if (!query || (type !== 'doctor' && type !== 'patient')) {
      return NextResponse.json(
        { error: 'Valid query and type (doctor or patient) parameters are required' },
        { status: 400 }
      );
    }

    if (type === 'patient' && auth.user.role === 'patient') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { db } = await connectToDatabase();
    const regex = { $regex: escapeRegex(query), $options: 'i' };

    const docs = await db
      .collection('users')
      .find({
        role: type,
        $or: [
          { fullName: regex },
          { firstName: regex },
          { lastName: regex },
          { name: regex },
          { email: regex },
        ],
      })
      .project({
        _id: 0,
        name: {
          $ifNull: [
            '$fullName',
            { $ifNull: ['$name', { $concat: ['$firstName', ' ', '$lastName'] }] },
          ],
        },
        email: 1,
        specialization: 1,
      })
      .limit(10)
      .toArray();

    return NextResponse.json(docs as unknown as AutocompleteUser[]);
  } catch (error: unknown) {
    console.error('GET /api/autocomplete error:', error);
    return NextResponse.json({ error: 'Failed to fetch autocomplete results' }, { status: 500 });
  }
}