#!/bin/bash

# Script to fetch available MURF AI voice IDs
# This helps you find a valid voice ID to use with the TTS hook

if [ -z "$MURF_API_KEY" ]; then
    echo "Error: MURF_API_KEY environment variable is not set"
    echo "Usage: export MURF_API_KEY='your_key_here' && ./get-voices.sh"
    exit 1
fi

echo "Fetching available MURF voices..."
echo ""

curl -s -X GET "https://api.murf.ai/v1/speech/voices" \
  -H "api-key: $MURF_API_KEY" \
  -H "Content-Type: application/json" | node -e "
const data = require('fs').readFileSync(0, 'utf-8');
try {
  const response = JSON.parse(data);

  if (response.voices && Array.isArray(response.voices)) {
    console.log('Available MURF Voices:');
    console.log('='.repeat(80));

    response.voices.forEach(voice => {
      console.log(\`Voice ID: \${voice.voiceId || voice.voice_id || 'N/A'}\`);
      console.log(\`  Name: \${voice.name || 'N/A'}\`);
      console.log(\`  Language: \${voice.language || voice.locale || 'N/A'}\`);
      console.log(\`  Gender: \${voice.gender || 'N/A'}\`);
      console.log(\`  Style: \${voice.style || voice.styles?.join(', ') || 'N/A'}\`);
      console.log('');
    });

    console.log('='.repeat(80));
    console.log(\`Total voices: \${response.voices.length}\`);
    console.log('');
    console.log('To use a voice, set the environment variable:');
    console.log('  export MURF_VOICE_ID=\"<voice_id_from_above>\"');
  } else {
    console.error('Unexpected response format:');
    console.log(JSON.stringify(response, null, 2));
  }
} catch (err) {
  console.error('Error parsing response:', err.message);
  console.log('Raw response:');
  console.log(data);
}
"

echo ""
echo "Tip: Common voice IDs might look like 'en-US-natalie' or just 'natalie'"
