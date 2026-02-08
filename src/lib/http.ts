import { NextResponse } from 'next/server';
import { GitHubError, type GitHubErrorKind } from './github';

const STATUS: Record<GitHubErrorKind, number> = {
  'not-found': 404,
  'rate-limit': 429,
  'no-token': 503,
  'bad-token': 503,
  upstream: 502,
};

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof GitHubError) {
    return NextResponse.json({ error: error.message, kind: error.kind }, { status: STATUS[error.kind] });
  }
  return NextResponse.json({ error: 'Something went wrong while reading GitHub.', kind: 'upstream' }, { status: 500 });
}
