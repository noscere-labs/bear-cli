#!/usr/bin/env node

/**
 * MURF TTS Stop Event Hook for Claude Code
 *
 * This hook automatically converts Claude's responses to speech using MURF AI's TTS API.
 * It runs on the 'Stop' event when Claude finishes responding and generates audio files.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load environment from .env file if it exists
const envPath = path.join(process.env.HOME, '.claude', 'murf-audio', '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
}

// Configuration
const CONFIG = {
  apiKey: process.env.MURF_API_KEY || '',
  apiUrl: 'https://api.murf.ai/v1/speech/generate',
  outputDir: process.env.MURF_OUTPUT_DIR || path.join(process.env.HOME, '.claude', 'murf-audio'),
  voiceId: process.env.MURF_VOICE_ID || 'en-UK-mason', // Default voice
  format: process.env.MURF_FORMAT || 'MP3',
  sampleRate: process.env.MURF_SAMPLE_RATE || 24000,
  enabled: process.env.MURF_ENABLED !== 'false', // Enable by default
  autoPlay: process.env.MURF_AUTO_PLAY === 'true', // Auto-play audio
  maxLength: 5000, // Max characters to convert (API limits may apply)
};

// Ensure output directory exists
if (!fs.existsSync(CONFIG.outputDir)) {
  fs.mkdirSync(CONFIG.outputDir, { recursive: true });
}

/**
 * Clean text for TTS - remove code blocks, special characters, etc.
 */
function cleanTextForTTS(text) {
  // Remove code blocks
  text = text.replace(/```[\s\S]*?```/g, '[code block omitted]');
  
  // Remove inline code
  text = text.replace(/`[^`]+`/g, '[code]');
  
  // Remove markdown links but keep text
  text = text.replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1');
  
  // Remove markdown formatting
  text = text.replace(/[*_~]/g, '');
  
  // Remove multiple newlines
  text = text.replace(/\n{3,}/g, '\n\n');
  
  // Trim
  text = text.trim();
  
  return text;
}

/**
 * Call MURF API to generate speech
 */
function generateSpeech(text, outputPath) {
  return new Promise((resolve, reject) => {
    const requestData = JSON.stringify({
      voiceId: CONFIG.voiceId,
      text: text,
      format: CONFIG.format,
      sampleRate: CONFIG.sampleRate,
      speed: 0, // Normal speed
      pitch: 0, // Normal pitch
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
              // Base64 encoded audio
              const audioBuffer = Buffer.from(response.encodedAudio, 'base64');
              fs.writeFileSync(outputPath, audioBuffer);
              resolve(outputPath);
            } else if (response.audioFile) {
              // Check if it's a URL or base64
              if (typeof response.audioFile === 'string' && response.audioFile.startsWith('http')) {
                // It's a URL, download it
                downloadAudio(response.audioFile, outputPath)
                  .then(resolve)
                  .catch(reject);
              } else {
                // It's base64
                const audioBuffer = Buffer.from(response.audioFile, 'base64');
                fs.writeFileSync(outputPath, audioBuffer);
                resolve(outputPath);
              }
            } else if (response.audioUrl) {
              // Legacy: If URL, download it
              downloadAudio(response.audioUrl, outputPath)
                .then(resolve)
                .catch(reject);
            } else {
              reject(new Error('No audio data in response. Keys: ' + Object.keys(response).join(', ')));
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

/**
 * Extract the last assistant message from transcript
 */
function getLastAssistantMessage(transcriptPath) {
  try {
    // Expand tilde to home directory
    const expandedPath = transcriptPath.startsWith('~')
      ? path.join(process.env.HOME, transcriptPath.slice(1))
      : transcriptPath;

    const transcript = fs.readFileSync(expandedPath, 'utf8');
    const lines = transcript.trim().split('\n');

    // Read JSONL file (each line is a JSON object)
    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        const entry = JSON.parse(lines[i]);

        // Claude Code transcript format has nested message object
        const message = entry.message || entry;

        // Look for assistant messages
        if (message.role === 'assistant' && message.content) {
          // Extract text from content blocks
          if (Array.isArray(message.content)) {
            const textBlocks = message.content
              .filter(block => block.type === 'text')
              .map(block => block.text)
              .join('\n');

            if (textBlocks) {
              return textBlocks;
            }
          } else if (typeof message.content === 'string') {
            return message.content;
          }
        }
      } catch (err) {
        // Skip malformed lines
        continue;
      }
    }

    return null;
  } catch (error) {
    console.error(`[MURF Hook] Error reading transcript: ${error.message}`);
    return null;
  }
}

/**
 * Main hook function for Stop event
 */
async function processStopEvent(hookData) {
  // Check if hook is enabled
  if (!CONFIG.enabled) {
    return;
  }

  // Check if API key is configured
  if (!CONFIG.apiKey) {
    console.error('[MURF Hook] API key not configured. Set MURF_API_KEY environment variable.');
    return;
  }

  // Prevent infinite loops - don't run if we triggered a continuation
  if (hookData.stop_hook_active) {
    console.log('[MURF Hook] Skipping (stop_hook_active is true)');
    return;
  }

  // Get the transcript path
  const transcriptPath = hookData.transcript_path;
  if (!transcriptPath) {
    console.error('[MURF Hook] No transcript_path in hook data');
    return;
  }

  // Extract the last assistant message
  const responseText = getLastAssistantMessage(transcriptPath);

  if (!responseText || responseText.length === 0) {
    console.log('[MURF Hook] No assistant message found in transcript');
    return;
  }

  // Clean text for TTS
  let cleanedText = cleanTextForTTS(responseText);

  // Truncate if too long
  if (cleanedText.length > CONFIG.maxLength) {
    cleanedText = cleanedText.substring(0, CONFIG.maxLength) + '...';
    console.log(`[MURF Hook] Text truncated to ${CONFIG.maxLength} characters`);
  }

  if (cleanedText.length < 10) {
    // Too short, skip
    console.log('[MURF Hook] Text too short, skipping');
    return;
  }

  try {
    // Generate unique filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const hash = crypto.createHash('md5').update(cleanedText.substring(0, 50)).digest('hex').substring(0, 8);
    const filename = `claude-response-${timestamp}-${hash}.${CONFIG.format.toLowerCase()}`;
    const outputPath = path.join(CONFIG.outputDir, filename);

    console.log(`[MURF Hook] Generating speech (${cleanedText.length} chars)...`);

    await generateSpeech(cleanedText, outputPath);

    console.log(`[MURF Hook] Audio saved: ${outputPath}`);

    // Optionally, auto-play (requires additional setup)
    if (process.env.MURF_AUTO_PLAY === 'true') {
      const { spawn } = require('child_process');

      // Try common audio players
      const players = ['afplay', 'mpg123', 'ffplay', 'aplay'];

      // Use spawn instead of exec for better control, and don't wait for completion
      const player = players[0]; // On macOS, use afplay directly
      spawn(player, [outputPath], {
        detached: true,
        stdio: 'ignore'
      }).unref(); // Allow the hook to exit while audio plays

      console.log(`[MURF Hook] Playing audio with ${player}...`);
    }
  } catch (error) {
    console.error(`[MURF Hook] Error generating speech: ${error.message}`);
  }
}

// Read hook data from stdin (Claude Code pipes Stop event data to hooks)
let inputData = '';

process.stdin.on('data', (chunk) => {
  inputData += chunk;
});

process.stdin.on('end', async () => {
  try {
    const hookData = JSON.parse(inputData);

    // Handle Stop event
    if (hookData.hook_event_name === 'Stop') {
      await processStopEvent(hookData);
    } else if (hookData.hook_event_name === 'Notification') {
      await processStopEvent(hookData);
    } else {
      console.error(`[MURF Hook] Unexpected event: ${hookData.hook_event_name}`);
    }
  } catch (error) {
    console.error(`[MURF Hook] Error: ${error.message}`);
  }
});
