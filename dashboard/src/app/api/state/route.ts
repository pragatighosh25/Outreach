import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function GET() {
  try {
    // Read the dashboard-state.json file located in the root of the project (one level up)
    const filePath = path.join(process.cwd(), '..', 'dashboard-state.json');
    const content = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(content);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      {
        stage: 'not_started',
        companies: [],
        prospects: [],
        emails: [],
        logs: ['No active pipeline run state file found. Start the pipeline to initialize.'],
        error: error.message
      },
      { status: 200 }
    );
  }
}
export const dynamic = 'force-dynamic';
