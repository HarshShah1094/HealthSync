import { Db } from 'mongodb';

interface CounterDoc {
  _id: string;
  seq: number;
}

export async function getHighestCaseNumberSeq(db: Db): Promise<number> {
  const docs = await db
    .collection('prescriptions')
    .find({ caseNumber: { $regex: /^CASE\d+$/i } }, { projection: { caseNumber: 1 } })
    .toArray();

  let maxSeq = 0;
  for (const doc of docs) {
    const match = String(doc.caseNumber || '').match(/^CASE(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }
  return maxSeq;
}

export function formatCaseNumber(seq: number): string {
  return `CASE${seq.toString().padStart(4, '0')}`;
}

export async function allocateNextCaseNumber(db: Db): Promise<string> {
  const counters = db.collection<CounterDoc>('counters');
  const existingCounter = await counters.findOne({ _id: 'caseNumber' });

  if (!existingCounter) {
    const initialMax = await getHighestCaseNumberSeq(db);
    await counters.updateOne(
      { _id: 'caseNumber' },
      { $setOnInsert: { seq: initialMax } },
      { upsert: true }
    );
  }

  const updated = await counters.findOneAndUpdate(
    { _id: 'caseNumber' },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  );

  const nextSeq = updated?.seq ?? 1;
  return formatCaseNumber(nextSeq);
}