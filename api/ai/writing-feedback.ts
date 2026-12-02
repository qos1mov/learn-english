import {handleWritingFeedback} from '../_lib/handler.js';

/**
 * Vercel Function (Node.js runtime, Web Request/Response signature). POST only:
 * other methods are not exported, so the platform answers them with 405.
 */
export function POST(request: Request): Promise<Response> {
  return handleWritingFeedback(request, {env: process.env});
}
