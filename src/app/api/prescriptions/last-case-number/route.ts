import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { requireAuth } from '../../utils/jwt';
import { formatCaseNumber, getHighestCaseNumberSeq } from '../../utils/caseNumber';

export async function GET(request: NextRequest) {
  const auth = requireAuth(request, ['doctor', 'admin']);
  if (auth.error) return auth.error;

  try {
    const { db } = await connectToDatabase();
    const maxSeq = await getHighestCaseNumberSeq(db);
    return NextResponse.json({ lastCaseNumber: formatCaseNumber(maxSeq) });
  } catch (error: unknown) {
    console.error('Error fetching last case number:', error);
    return NextResponse.json({ error: 'Failed to fetch last case number' }, { status: 500 });
  }
}