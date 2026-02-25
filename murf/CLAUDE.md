# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a MURF AI Text-to-Speech integration for Claude Code that automatically converts Claude's responses into natural-sounding audio using the MURF API. It implements a post-response hook that processes text, calls the MURF API, and saves audio files locally.

## Architecture

**Core Components:**
- `murf-tts-hook.js` - Main Node.js hook script that processes Claude responses and interfaces with MURF API
- Shell scripts for installation, testing, and voice discovery
- Environment-based configuration system

**Hook Flow:**
1. Claude Code sends response JSON via stdin to the hook
2. Hook cleans text (removes code blocks, markdown formatting)
3. Text sent to MURF API (https://api.murf.ai/v1/speech/generate)
4. Audio response (base64 or URL) is saved to local filesystem
5. Optional auto-playback using system audio players

**Configuration:**
- All settings via environment variables (MURF_API_KEY, MURF_VOICE_ID, etc.)
- Hook installed in `~/.config/claude-code/hooks/post-response/`
- Audio output to `~/.claude/murf-audio/` by default
- Claude Code config at `~/.config/claude-code/config.json`

## Common Commands

**Installation:**
```bash
# Quick install
./quick-install.sh YOUR_API_KEY

# Manual install
mkdir -p ~/.config/claude-code/hooks/post-response
cp murf-tts-hook.js ~/.config/claude-code/hooks/post-response/
chmod +x ~/.config/claude-code/hooks/post-response/murf-tts-hook.js
```

**Testing:**
```bash
# Test the hook installation
./test-murf-hook.sh

# Test manually with custom text
echo '{"content":"Test message"}' | node murf-tts-hook.js

# Fetch available voices
./get-voices.sh
```

**Configuration:**
```bash
# Add to shell profile (~/.bashrc, ~/.zshrc, etc.)
export MURF_API_KEY="your_key"
export MURF_VOICE_ID="en-UK-mason"
export MURF_OUTPUT_DIR="$HOME/.claude/murf-audio"

# Temporarily disable/enable
export MURF_ENABLED=false
export MURF_ENABLED=true

# Enable auto-play
export MURF_AUTO_PLAY=true
```

## Important Implementation Details

**Text Cleaning (murf-tts-hook.js:35-55):**
- Strips code blocks, inline code, markdown links and formatting
- Truncates to 5000 char max (CONFIG.maxLength)
- Rejects responses shorter than 10 characters

**API Integration (murf-tts-hook.js:60-143):**
- Uses Node.js native `https` module (no external dependencies)
- MURF API returns audio as URL in `audioFile` field (not base64)
- Hook downloads audio from the provided URL and saves to local filesystem
- Supports fallback to `encodedAudio` field if API returns base64
- Error handling for 401 (auth), 429 (rate limit), 500 (server) errors

**File Naming:**
- Format: `claude-response-{timestamp}-{hash}.{format}`
- Timestamp: ISO format with colons/dots replaced by hyphens
- Hash: First 8 chars of MD5 hash of text (first 50 chars)

**Audio Playback:**
- Tries players in order: `afplay` (macOS), `mpg123`, `ffplay`, `aplay` (Linux)
- Only when MURF_AUTO_PLAY=true

## Environment Variables

Required:
- `MURF_API_KEY` - API key from https://murf.ai/api/dashboard

Optional:
- `MURF_VOICE_ID` - Voice ID (default: "en-UK-mason")
- `MURF_FORMAT` - Audio format: MP3, WAV, FLAC, OGG (default: "MP3")
- `MURF_SAMPLE_RATE` - Sample rate in Hz (default: 24000)
- `MURF_OUTPUT_DIR` - Output directory (default: "~/.claude/murf-audio")
- `MURF_ENABLED` - Enable/disable hook (default: true)
- `MURF_AUTO_PLAY` - Auto-play audio (default: false)

## Development Notes

**Hook Standard:**
- Must be executable Node.js script with shebang `#!/usr/bin/env node`
- Reads JSON from stdin (Claude Code pipes response)
- Should not block or take excessive time
- Errors should be logged to stderr but not fail the hook

**API Constraints:**
- MURF API has character/usage limits based on plan tier
- Rate limiting may occur with frequent requests
- Voice IDs are specific to MURF's voice library (150+ voices, 35+ languages)

**Security Considerations:**
- API key stored in environment variables (not in code)
- Example file `.env.murf.example` contains placeholder key (should be gitignored in production)
- No sensitive data in audio filenames (only timestamp + short hash)
