#!/usr/bin/env node

/**
 * MURF TTS CLI - Standalone script for Bear CLI integration
 *
 * Usage:
 *   node murf-cli.js < input.json
 *
 * Input JSON format:
 *   {
 *     "text": "Text to convert to speech",
 *     "voiceId": "en-UK-mason",
 *     "format": "MP3",
 *     "sampleRate": 24000
 *   }
 *
 * Output: Audio file path (printed to stdout)
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load environment from .env file if it exists
const envPath = path.join(process.env.HOME, '.config', 'bear-cli', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      if (!process.env[key]) {
        process.env[key] = value.replace(/^["']|["']$/g, '');
      }
    }
  });
}

// Configuration
const CONFIG = {
  apiKey: process.env.MURF_API_KEY || '',
  apiUrl: 'https://api.murf.ai/v1/speech/generate',
  outputDir: (process.env.MURF_OUTPUT_DIR || path.join(process.env.HOME, '.config', 'bear-cli', 'audio'))
    .replace('~', process.env.HOME),
  voiceId: process.env.MURF_VOICE_ID || 'en-UK-mason',
  format: process.env.MURF_FORMAT || 'MP3',
  sampleRate: parseInt(process.env.MURF_SAMPLE_RATE) || 24000,
};

// Ensure output directory exists
if (!fs.existsSync(CONFIG.outputDir)) {
  fs.mkdirSync(CONFIG.outputDir, { recursive: true });
}

/**
 * Call MURF API to generate speech
 */
function generateSpeech(text, voiceId, format, sampleRate, outputPath) {
  return new Promise((resolve, reject) => {
    const requestData = JSON.stringify({
      voiceId: voiceId || CONFIG.voiceId,
      text: text,
      format: format || CONFIG.format,
      sampleRate: sampleRate || CONFIG.sampleRate,
      speed: 0,
      pitch: 0,
    });

    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': CONFIG.apiKey,
        'Content-Length': Buffer.byteLength(requestData),
      },
    };

    const req = https.request(CONFIG.apiUrl, options, (res) => {
      if (res.statusCode === 200) {
        const chunks = [];

        res.on('data', (chunk) => {
          chunks.push(chunk);
        });

        res.on('end', () => {
          try {
            const response = JSON.parse(Buffer.concat(chunks).toString());

            // MURF API returns audio as URL in 'audioFile' field or base64 in 'encodedAudio'
            if (response.encodedAudio) {
              const audioBuffer = Buffer.from(response.encodedAudio, 'base64');
              fs.writeFileSync(outputPath, audioBuffer);
              resolve(outputPath);
            } else if (response.audioFile) {
              if (typeof response.audioFile === 'string' && response.audioFile.startsWith('http')) {
                downloadAudio(response.audioFile, outputPath)
                  .then(resolve)
                  .catch(reject);
              } else {
                const audioBuffer = Buffer.from(response.audioFile, 'base64');
                fs.writeFileSync(outputPath, audioBuffer);
                resolve(outputPath);
              }
            } else if (response.audioUrl) {
              downloadAudio(response.audioUrl, outputPath)
                .then(resolve)
                .catch(reject);
            } else {
              reject(new Error('No audio data in response'));
            }
          } catch (err) {
            reject(err);
          }
        });
      } else {
        let errorData = '';
        res.on('data', (chunk) => errorData += chunk);
        res.on('end', () => {
          reject(new Error(`MURF API error (${res.statusCode}): ${errorData}`));
        });
      }
    });

    req.on('error', reject);
    req.write(requestData);
    req.end();
  });
}

/**
 * Download audio from URL
 */
function downloadAudio(url, outputPath) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        const fileStream = fs.createWriteStream(outputPath);
        res.pipe(fileStream);
        fileStream.on('finish', () => {
          fileStream.close();
          resolve(outputPath);
        });
      } else {
        reject(new Error(`Failed to download audio: ${res.statusCode}`));
      }
    }).on('error', reject);
  });
}

// Main: Read input from stdin
let inputData = '';

process.stdin.on('data', (chunk) => {
  inputData += chunk;
});

process.stdin.on('end', async () => {
  try {
    const input = JSON.parse(inputData);

    // Validate required fields
    if (!input.text) {
      console.error('ERROR: text field required');
      process.exit(1);
    }

    if (!CONFIG.apiKey) {
      console.error('ERROR: MURF_API_KEY not configured');
      process.exit(1);
    }

    // Generate output filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const hash = crypto.createHash('md5').update(input.text.substring(0, 50)).digest('hex').substring(0, 8);
    const format = (input.format || CONFIG.format).toLowerCase();
    const filename = `bear-tts-${timestamp}-${hash}.${format}`;
    const outputPath = path.join(CONFIG.outputDir, filename);

    // Generate speech
    const result = await generateSpeech(
      input.text,
      input.voiceId,
      input.format,
      input.sampleRate,
      outputPath
    );

    // Output the file path
    console.log(result);
    process.exit(0);
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
});
