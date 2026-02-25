#!/bin/bash

# Test script for MURF TTS Hook
# This script helps verify your hook setup before using it with Claude Code

echo "=== MURF TTS Hook Test Script ==="
echo ""

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed or not in PATH"
    exit 1
fi
echo "✓ Node.js found: $(node --version)"

# Check if hook script exists
HOOK_PATH="$HOME/.config/claude-code/hooks/post-response/murf-tts-hook.js"
if [ ! -f "$HOOK_PATH" ]; then
    echo "❌ Hook script not found at: $HOOK_PATH"
    echo "   Please install the hook first (see MURF_SETUP_GUIDE.md)"
    exit 1
fi
echo "✓ Hook script found"

# Check if script is executable
if [ ! -x "$HOOK_PATH" ]; then
    echo "⚠️  Warning: Hook script is not executable"
    echo "   Run: chmod +x $HOOK_PATH"
fi

# Check environment variables
echo ""
echo "=== Environment Configuration ==="

if [ -z "$MURF_API_KEY" ]; then
    echo "❌ MURF_API_KEY is not set"
    echo "   Please set your API key: export MURF_API_KEY='your_key_here'"
    exit 1
else
    echo "✓ MURF_API_KEY is set (${#MURF_API_KEY} characters)"
fi

echo "✓ MURF_VOICE_ID: ${MURF_VOICE_ID:-en-UK-mason (default)}"
echo "✓ MURF_FORMAT: ${MURF_FORMAT:-MP3 (default)}"
echo "✓ MURF_OUTPUT_DIR: ${MURF_OUTPUT_DIR:-~/.claude/murf-audio (default)}"
echo "✓ MURF_ENABLED: ${MURF_ENABLED:-true (default)}"

# Check output directory
OUTPUT_DIR="${MURF_OUTPUT_DIR:-$HOME/.claude/murf-audio}"
OUTPUT_DIR="${OUTPUT_DIR/#\~/$HOME}"  # Expand ~ to home directory

if [ ! -d "$OUTPUT_DIR" ]; then
    echo ""
    echo "⚠️  Output directory doesn't exist: $OUTPUT_DIR"
    echo "   The hook will create it automatically"
fi

# Test the hook with sample data
echo ""
echo "=== Testing Hook ==="
echo "Sending test response to hook..."

TEST_JSON='{"content":"This is a test of the MURF text to speech integration. If you can hear this, the hook is working correctly."}'

echo "$TEST_JSON" | node "$HOOK_PATH" 2>&1

echo ""
echo "=== Test Complete ==="
echo ""
echo "Check the output directory for generated audio:"
echo "  ls -lh $OUTPUT_DIR"
echo ""
echo "If you see any errors above, refer to the troubleshooting section in MURF_SETUP_GUIDE.md"
