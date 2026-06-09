import 'dotenv/config';  // <-- must come before anything else

import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import fs from 'fs';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

const THERAPIST = 'WuBPEavIaQB56EnsGvFh';
const MARK = 'UgBBYS2sOqTuMpoF3BR0';
const VICTORIA = 'qSeXEcewz7tA0Q0qk9fH';
const KELLI_LASHEA = 'Z5JpFCNFIz8Nhe4KEikq';
const JOSH_KIDS = 'nzFihrBIvB34imQBuxub';
const VOICE_ID = JOSH_KIDS;

const file_name = 'transcript.mp3';
const transcript = `
Hi Kevin. We're gonna rock this demo. This is a demo of an AI voice sample!

...



You Can't Pour from an Empty Cup!

...
You are the center of your child's universe.


If you have nothing left, you have nothing to give your child.
...

You must take care of yourself to take care of your child.
`;

const { data, rawResponse } = await client.textToSpeech
  .convert(VOICE_ID, {
    text: transcript,
    modelId: 'eleven_multilingual_v2',
  })
  .withRawResponse();

console.log('status:', rawResponse.status);

// ✅ write stream to file
await pipeline(
  Readable.fromWeb(data),
  fs.createWriteStream(`public/${file_name}`)
);

console.log(`Saved to public/${file_name}`);