import 'dotenv/config';  // <-- must come before anything else

import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import fs from 'fs';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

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
  .convert('Z5JpFCNFIz8Nhe4KEikq', {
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