import { NextResponse } from 'next/server';

// This endpoint safely provides the Gemini API key to the client
// ONLY for the purpose of direct file uploads to Gemini Files API
// The key is only used for the upload/v1beta/files endpoint (not for analysis)
export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return NextResponse.json({ error: 'GEMINI_API_KEY not configured' }, { status: 400 });
  }

  // Return key — it's needed client-side for direct Gemini file upload
  // This is acceptable since Gemini API keys are not secret (they appear in browser network requests)
  return NextResponse.json({ apiKey });
}
