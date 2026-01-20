package util

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"time"
)

// Config represents the bear-cli configuration stored in ~/.bear-cli/config.json
type Config struct {
	Token                  string    `json:"token"`
	CallbackPort           int       `json:"callback_port"`
	CallbackTimeoutSeconds int       `json:"callback_timeout_seconds"`
	ShowWindow             bool      `json:"show_window"`
	OutputFormat           string    `json:"output_format"`
	LastUpdated            time.Time `json:"last_updated"`
}

// DefaultConfig returns a Config with sensible defaults
func DefaultConfig() Config {
	return Config{
		CallbackPort:           8765,
		CallbackTimeoutSeconds: 10,
		ShowWindow:             false,
		OutputFormat:           "json",
		Token:                  "",
		LastUpdated:            time.Now(),
	}
}

// ConfigPath returns the path to the config file (~/.bear-cli/config.json)
func ConfigPath() (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".bear-cli", "config.json"), nil
}

// EnsureConfigDir creates the ~/.bear-cli directory if it doesn't exist
func EnsureConfigDir() error {
	path, err := ConfigPath()
	if err != nil {
		return err
	}

	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return fmt.Errorf("failed to create config directory: %w", err)
	}
	return nil
}

// LoadConfig reads and parses the config file, returning defaults if not found
func LoadConfig() (Config, error) {
	path, err := ConfigPath()
	if err != nil {
		return Config{}, err
	}

	// If config doesn't exist, return defaults
	if _, err := os.Stat(path); os.IsNotExist(err) {
		return DefaultConfig(), nil
	}

	// Read and unmarshal the config file
	data, err := os.ReadFile(path)
	if err != nil {
		return Config{}, fmt.Errorf("failed to read config file: %w", err)
	}

	var config Config
	if err := json.Unmarshal(data, &config); err != nil {
		return Config{}, fmt.Errorf("failed to parse config file: %w", err)
	}

	return config, nil
}

// SaveConfig writes the config to the config file
func SaveConfig(config Config) error {
	// Update the timestamp when saving
	config.LastUpdated = time.Now()

	// Ensure the config directory exists
	if err := EnsureConfigDir(); err != nil {
		return err
	}

	path, err := ConfigPath()
	if err != nil {
		return err
	}

	// Marshal to JSON with indentation for readability
	data, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal config: %w", err)
	}

	// Write to file with restricted permissions (user-readable only)
	if err := os.WriteFile(path, data, 0600); err != nil {
		return fmt.Errorf("failed to write config file: %w", err)
	}

	return nil
}

// GetToken retrieves the stored API token
// Checks environment variable first, then config file
func GetToken() (string, error) {
	// Environment variable takes precedence
	if token := os.Getenv("BEAR_TOKEN"); token != "" {
		return token, nil
	}

	config, err := LoadConfig()
	if err != nil {
		return "", err
	}

	return config.Token, nil
}

// SetToken stores the API token in the config file
func SetToken(token string) error {
	config, err := LoadConfig()
	if err != nil {
		return err
	}

	config.Token = token
	return SaveConfig(config)
}

// MaskToken returns a masked version of the token for display
// Shows first 6 chars and last 6 chars, with *** in between
func MaskToken(token string) string {
	if len(token) <= 12 {
		return "***"
	}
	return token[:6] + "***" + token[len(token)-6:]
}
