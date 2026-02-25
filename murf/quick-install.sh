#!/bin/bash

# Quick installation script for MURF TTS Hook
# This script automates the installation process

set -e

echo "=== MURF TTS Hook Quick Installer ==="
echo ""

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Check if API key is provided
if [ -z "$1" ]; then
    echo "Usage: ./quick-install.sh YOUR_MURF_API_KEY"
    echo ""
    echo "Example: ./quick-install.sh sk_1234567890abcdef"
    echo ""
    echo "Get your API key from: https://murf.ai/api/dashboard"
    exit 1
fi

MURF_API_KEY="$1"

# Create directories
echo "Creating directories..."
mkdir -p ~/.config/claude-code/hooks/post-response
mkdir -p ~/.claude/murf-audio

# Copy hook script
echo "Installing hook script..."
cp "$SCRIPT_DIR/murf-tts-hook.js" ~/.config/claude-code/hooks/post-response/
chmod +x ~/.config/claude-code/hooks/post-response/murf-tts-hook.js

# Detect shell
SHELL_NAME=$(basename "$SHELL")
case "$SHELL_NAME" in
    bash)
        PROFILE="$HOME/.bashrc"
        if [ "$(uname)" == "Darwin" ]; then
            PROFILE="$HOME/.bash_profile"
        fi
        ;;
    zsh)
        PROFILE="$HOME/.zshrc"
        ;;
    fish)
        PROFILE="$HOME/.config/fish/config.fish"
        ;;
    *)
        PROFILE="$HOME/.profile"
        ;;
esac

# Add environment variables
echo "Adding environment variables to $PROFILE..."

if ! grep -q "MURF_API_KEY" "$PROFILE" 2>/dev/null; then
    echo "" >> "$PROFILE"
    echo "# MURF AI TTS Configuration" >> "$PROFILE"
    echo "export MURF_API_KEY=\"$MURF_API_KEY\"" >> "$PROFILE"
    echo "export MURF_VOICE_ID=\"en-UK-mason\"" >> "$PROFILE"
    echo "export MURF_OUTPUT_DIR=\"\$HOME/.claude/murf-audio\"" >> "$PROFILE"
    echo "✓ Environment variables added"
else
    echo "⚠️  MURF_API_KEY already exists in $PROFILE - skipping"
fi

# Update Claude Code config
CONFIG_FILE="$HOME/.config/claude-code/config.json"
echo "Updating Claude Code configuration..."

if [ -f "$CONFIG_FILE" ]; then
    # Backup existing config
    cp "$CONFIG_FILE" "$CONFIG_FILE.backup"
    echo "✓ Backed up existing config to $CONFIG_FILE.backup"
fi

# Create or update config
if [ ! -f "$CONFIG_FILE" ] || ! grep -q "Stop" "$CONFIG_FILE" 2>/dev/null; then
    cat > "$CONFIG_FILE" << 'CONFIGEOF'
{
  "hooks": {
    "Stop": {
      "*": [
        "~/.config/claude-code/hooks/post-response/murf-tts-hook.js"
      ]
    },
    "Notification": {
      "*": [
        "~/.config/claude-code/hooks/post-response/murf-tts-hook.js"
      ]
    }
  }
}
CONFIGEOF
    echo "✓ Created Claude Code config"
else
    echo "⚠️  Claude Code config already has Stop hooks"
    echo "   Please manually add: ~/.config/claude-code/hooks/post-response/murf-tts-hook.js"
fi

# Create .env file for VSCode compatibility (VSCode doesn't inherit shell environment)
cat > ~/.claude/murf-audio/.env << ENVEOF
MURF_API_KEY=$MURF_API_KEY
MURF_AUTO_PLAY=true
MURF_VOICE_ID=en-UK-mason
ENVEOF
echo "✓ Created .env file for VSCode compatibility"

# Reload environment
export MURF_API_KEY="$MURF_API_KEY"

echo ""
echo "=== Installation Complete! ==="
echo ""
echo "Next steps:"
echo "1. Reload your shell: source $PROFILE"
echo "2. Test the installation: ./test-murf-hook.sh"
echo "3. Start using Claude Code - responses will automatically be converted to speech!"
echo ""
echo "Configuration:"
echo "  - Hook location: ~/.config/claude-code/hooks/post-response/murf-tts-hook.js"
echo "  - Audio output: ~/.claude/murf-audio/"
echo "  - Config file: ~/.config/claude-code/config.json"
echo ""
echo "For more information, see: MURF_SETUP_GUIDE.md"
