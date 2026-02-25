# MURF AI TTS Integration for Claude Code

This integration automatically converts Claude's responses to speech using MURF AI's Text-to-Speech API.

## Prerequisites

1. **MURF Account**: Sign up at [https://murf.ai](https://murf.ai)
2. **API Key**: Generate your API key from the [MURF API Dashboard](https://murf.ai/api/dashboard)
3. **Node.js**: The hook requires Node.js (built-in with Claude Code)

## Installation Steps

### Step 1: Get Your MURF API Key

1. Log in to your MURF account
2. Navigate to the API Dashboard: https://murf.ai/api/dashboard
3. Generate a new API key
4. Copy and save the key securely

### Step 2: Install the Hook

1. **Copy the hook script** to your Claude Code hooks directory:

```bash
# Create hooks directory if it doesn't exist
mkdir -p ~/.config/claude-code/hooks/post-response

# Copy the hook script
cp murf-tts-hook.js ~/.config/claude-code/hooks/post-response/
```

2. **Make the script executable**:

```bash
chmod +x ~/.config/claude-code/hooks/post-response/murf-tts-hook.js
```

### Step 3: Configure Environment Variables

Add your MURF API key and configuration to your shell profile:

**For Bash** (`~/.bashrc` or `~/.bash_profile`):

```bash
export MURF_API_KEY="your_api_key_here"
export MURF_VOICE_ID="en-UK-mason"  # Optional: choose your preferred voice
export MURF_OUTPUT_DIR="$HOME/.claude/murf-audio"  # Optional: custom output directory
```

**For Zsh** (`~/.zshrc`):

```bash
export MURF_API_KEY="your_api_key_here"
export MURF_VOICE_ID="en-UK-mason"
export MURF_OUTPUT_DIR="$HOME/.claude/murf-audio"
```

**For Fish** (`~/.config/fish/config.fish`):

```fish
set -x MURF_API_KEY "your_api_key_here"
set -x MURF_VOICE_ID "en-UK-mason"
set -x MURF_OUTPUT_DIR "$HOME/.claude/murf-audio"
```

After editing, reload your shell:

```bash
source ~/.bashrc  # or ~/.zshrc, etc.
```

### Step 4: Enable the Hook in Claude Code

Edit your Claude Code configuration file:

```bash
nano ~/.config/claude-code/config.json
```

Add or update the hooks section:

```json
{
  "hooks": {
    "post-response": [
      "~/.config/claude-code/hooks/post-response/murf-tts-hook.js"
    ]
  }
}
```

## Configuration Options

All configuration is done via environment variables:

| Variable           | Required | Default                | Description                        |
| ------------------ | -------- | ---------------------- | ---------------------------------- |
| `MURF_API_KEY`     | **Yes**  | -                      | Your MURF API key                  |
| `MURF_VOICE_ID`    | No       | `en-UK-mason`          | Voice to use for TTS               |
| `MURF_FORMAT`      | No       | `MP3`                  | Audio format (MP3, WAV, FLAC, OGG) |
| `MURF_SAMPLE_RATE` | No       | `24000`                | Sample rate in Hz                  |
| `MURF_OUTPUT_DIR`  | No       | `~/.claude/murf-audio` | Where to save audio files          |
| `MURF_ENABLED`     | No       | `true`                 | Enable/disable the hook            |
| `MURF_AUTO_PLAY`   | No       | `false`                | Auto-play generated audio          |

### Available Voices

MURF offers 150+ voices in 35+ languages. Here are some popular options:

**English (US):**

- `en-UK-mason` (Male, professional)
- `en-US-sara` (Female, friendly)
- `en-US-terrell` (Male, narrator)
- `en-US-natalie` (Female, conversational)

**English (UK):**

- `en-GB-william` (Male, british)
- `en-GB-charlotte` (Female, british)

**Other Languages:**

- `es-ES-pablo` (Spanish)
- `fr-FR-antoine` (French)
- `de-DE-klaus` (German)
- `ja-JP-akira` (Japanese)

For the complete list, visit: https://murf.ai/api/docs/voices

## Usage

Once installed and configured, the hook will automatically:

1. **Trigger** after every Claude response
2. **Clean** the response text (removes code blocks, markdown, etc.)
3. **Generate** speech via MURF API
4. **Save** the audio file to your configured output directory

Audio files are named with timestamps:

```
claude-response-2026-01-13T17-30-45-abc123.mp3
```

### Disabling Temporarily

To temporarily disable the hook without removing it:

```bash
export MURF_ENABLED=false
```

Re-enable with:

```bash
export MURF_ENABLED=true
```

### Auto-Play Audio

To automatically play audio after generation (requires audio player):

```bash
export MURF_AUTO_PLAY=true
```

The hook will try these players in order: `afplay` (macOS), `mpg123`, `ffplay`, `aplay` (Linux).

## Troubleshooting

### Hook Not Running

1. **Check Claude Code config**:

   ```bash
   cat ~/.config/claude-code/config.json
   ```

   Ensure the hook path is listed under `"post-response"`

2. **Check script permissions**:

   ```bash
   ls -la ~/.config/claude-code/hooks/post-response/murf-tts-hook.js
   ```

   Should show executable permissions (`-rwxr-xr-x`)

3. **Check environment variables**:
   ```bash
   echo $MURF_API_KEY
   ```
   Should display your API key

### API Errors

- **401 Unauthorized**: Check your API key is correct
- **429 Rate Limited**: You've exceeded your API quota
- **500 Server Error**: MURF API issue, try again later

Check Claude Code logs for detailed error messages:

```bash
tail -f ~/.config/claude-code/logs/hooks.log
```

### No Audio Generated

1. Check the output directory exists:

   ```bash
   ls -la ~/.claude/murf-audio/
   ```

2. Check MURF API status: https://status.murf.ai

3. Test the hook manually:
   ```bash
   echo '{"content":"Hello, this is a test"}' | node ~/.config/claude-code/hooks/post-response/murf-tts-hook.js
   ```

## Advanced Usage

### Custom Voice per Session

You can override the voice for a specific session:

```bash
MURF_VOICE_ID="en-US-sara" claude-code
```

### Batch Process Old Responses

If you want to generate audio for saved conversations:

```bash
# Create a simple wrapper script
cat conversation.txt | while read line; do
  echo "{\"content\":\"$line\"}" | node murf-tts-hook.js
done
```

### Integration with Other Tools

The generated audio files can be used with:

- **Video editing**: Add voiceovers to videos
- **Podcast production**: Convert scripts to audio
- **Accessibility**: Screen reading assistance
- **Learning**: Listen to Claude's explanations

## API Limits

MURF API has usage limits depending on your plan:

- Free tier: Limited characters per month
- Paid plans: Higher quotas

Monitor your usage at: https://murf.ai/api/dashboard

## Resources

- MURF API Documentation: https://murf.ai/api/docs
- Quickstart Guide: https://murf.ai/api/docs/introduction/quickstart
- Voice Library: https://murf.ai/resources/voices
- API Dashboard: https://murf.ai/api/dashboard
- Support: https://murf.ai/support

## Uninstalling

To remove the integration:

```bash
# Remove the hook
rm ~/.config/claude-code/hooks/post-response/murf-tts-hook.js

# Remove from config
nano ~/.config/claude-code/config.json
# (remove the murf-tts-hook.js line)

# Remove environment variables from your shell profile
# (delete the MURF_* export lines)

# Optionally, remove audio files
rm -rf ~/.claude/murf-audio/
```

---

**Note**: This integration was created for Claude Code. For questions about the MURF API itself, please refer to MURF's official documentation or contact their support team.
