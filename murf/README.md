# MURF AI TTS Integration for Claude Code

Automatically convert Claude's responses to natural-sounding speech using MURF AI's Text-to-Speech API.

## 📦 What's Included

- **murf-tts-hook.js** - The main post-response hook that integrates with Claude Code
- **MURF_SETUP_GUIDE.md** - Comprehensive installation and configuration guide
- **quick-install.sh** - Automated installation script
- **test-murf-hook.sh** - Test script to verify your setup
- **.env.murf.example** - Environment variable template

## 🚀 Quick Start

### Option 1: Quick Install (Recommended)

```bash
./quick-install.sh YOUR_MURF_API_KEY
source ~/.bashrc  # or ~/.zshrc
./test-murf-hook.sh
```

### Option 2: Manual Install

1. Get your API key from https://murf.ai/api/dashboard
2. Follow the detailed steps in **MURF_SETUP_GUIDE.md**

## ✨ Features

- ✅ Automatic TTS conversion of Claude's responses
- ✅ Smart text cleaning (removes code blocks, markdown formatting)
- ✅ Configurable voices (150+ voices in 35+ languages)
- ✅ Multiple audio formats (MP3, WAV, FLAC, OGG)
- ✅ Customizable output directory
- ✅ Optional auto-play
- ✅ Easy enable/disable toggle

## 📋 Requirements

- Node.js (included with Claude Code)
- MURF AI account and API key
- Claude Code installed

## 🎯 How It Works

1. Claude generates a response
2. The hook automatically triggers
3. Text is cleaned and sent to MURF API
4. Audio file is generated and saved
5. (Optional) Audio plays automatically

## 📚 Documentation

- **MURF_SETUP_GUIDE.md** - Complete installation and configuration guide
- **.env.murf.example** - Configuration options reference

## 🔧 Configuration

Set these environment variables in your shell profile:

```bash
export MURF_API_KEY="your_api_key_here"
export MURF_VOICE_ID="en-UK-mason"  # Optional
export MURF_OUTPUT_DIR="$HOME/.claude/murf-audio"  # Optional
```

## 🧪 Testing

Run the test script to verify everything is working:

```bash
./test-murf-hook.sh
```

## 📖 Resources

- [MURF API Documentation](https://murf.ai/api/docs)
- [MURF Voice Library](https://murf.ai/resources/voices)
- [MURF API Dashboard](https://murf.ai/api/dashboard)

## 🐛 Troubleshooting

If you encounter issues:

1. Check that your API key is set: `echo $MURF_API_KEY`
2. Verify the hook is executable: `ls -la ~/.config/claude-code/hooks/post-response/`
3. Test manually: `./test-murf-hook.sh`
4. See the troubleshooting section in MURF_SETUP_GUIDE.md

## 💡 Tips

- Use `MURF_ENABLED=false` to temporarily disable
- Choose different voices with `MURF_VOICE_ID`
- Audio files are timestamped for easy organization
- Set `MURF_AUTO_PLAY=true` for immediate playback

## 📝 License

This integration is provided as-is for use with Claude Code and MURF AI services.

---

**Ready to get started?** Run `./quick-install.sh YOUR_API_KEY` or read **MURF_SETUP_GUIDE.md** for detailed instructions.
