import {handleSpeakingFeedback} from '../_lib/speakingHandler.js';

/**
 * Vercel Function (Node.js runtime, Web Request/Response signature). POST only:
 * other methods are not exported, so the platform answers them with 405.
 */
export function POST(request: Request): Promise<Response> {
  return handleSpeakingFeedback(request, {env: process.env});
}
