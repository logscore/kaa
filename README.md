# 🐦 Kaa - Kaa Extension

A Visual Studio Code extension that allows you to post to X (formerly Twitter) directly from your IDE using a beautiful React-based GUI.

## Features

- **🔐 Secure Authentication**: Sign in with your X API key using VS Code's secure SecretStorage
- **✍️ Beautiful Post Interface**: Modern React-based GUI for composing posts
- **📝 Character Counter**: Real-time character counting with visual feedback
- **🚀 Direct Posting**: Post to X without leaving your development environment
- **🔒 Secure Storage**: API keys are stored securely using VS Code's built-in security features

## Prerequisites

Before using this extension, you'll need:

1. **X Developer Account**: Sign up at [developer.twitter.com](https://developer.twitter.com)
2. **X API Key**: Generate a Bearer token from your X Developer Portal
3. **VS Code**: Version 1.103.0 or higher

## Installation

1. Clone this repository or download the extension
2. Install dependencies:

   ```bash
   bun install
   ```

3. Build the extension:

   ```bash
   bun run compile
   bun run webview
   ```

4. Press `F5` in VS Code to run the extension in a new Extension Development Host window

## Setup

### 1. Get Your X API Key

1. Go to [developer.twitter.com](https://developer.twitter.com)
2. Sign in with your X account
3. Create a new app or use an existing one
4. Navigate to "Keys and Tokens"
5. Copy your **Bearer Token** (it should start with "Bearer ")

### 2. Sign In to the Extension

1. Open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
2. Type "Kaa: Sign In" and select it
3. Enter your Bearer token when prompted
4. The extension will validate your credentials and sign you in

## Usage

### Commands

The extension provides three main commands:

- **`Kaa: Sign In`** - Authenticate with your X API key
- **`Kaa: Create Post`** - Open the post creation interface
- **`Kaa: Sign Out`** - Clear your stored credentials

### Creating a Post

1. Use the Command Palette to run "Kaa: Create Post"
2. A new panel will open with the post interface
3. Type your post content (up to 280 characters)
4. Click "Post to X" to submit
5. You'll see real-time feedback on your post status

### Character Counter

The interface includes a character counter that:

- Shows current character count out of 280
- Changes color to warn when approaching the limit
- Prevents posting when over the limit

## Security

- **API Key Storage**: Your X API key is stored securely using VS Code's SecretStorage API
- **No Local Files**: Credentials are never stored in plain text files
- **Secure Communication**: All API requests use HTTPS with proper authentication headers

## Development

### Project Structure

```bash
src/
├── extension.ts          # Main extension entry point
├── services/            # Business logic services
│   ├── authService.ts   # Authentication management
│   └── xApiService.ts   # X API communication
├── types/               # TypeScript type definitions
│   └── index.ts
└── webview/            # React webview components
    ├── components/      # React components
    │   ├── App.tsx
    │   ├── PostForm.tsx
    │   ├── AuthInfo.tsx
    └── └── StatusMessage.tsx
    └── index.tsx        # Webview entry point
```

### Building

```bash
# Compile TypeScript
bun run compile

# Build webview bundle
bun run webview

# Watch mode for development
bun run webview-watch
```

### Testing

```bash
bun run test
```

## Troubleshooting

### Common Issues

1. **"Invalid API Key" Error**
   - Ensure your Bearer token starts with "Bearer "
   - Check that your X Developer App has the necessary permissions
   - Verify your API key hasn't expired

2. **"Rate Limit Exceeded" Error**
   - X has rate limits on API calls
   - Wait for the specified retry time before posting again

3. **"Not Authenticated" Error**
   - Use "Kaa: Sign In" to authenticate first
   - Check that your credentials are still valid

### Debug Mode

To enable debug logging:

1. Open VS Code settings
2. Search for "Kaa" or "kaa"
3. Enable debug logging options

## API Endpoints

The extension uses the following X API endpoints:

- **Authentication**: `GET /2/users/me` - Validate API key and get user info
- **Post Creation**: `POST /2/tweets` - Create new posts

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

If you encounter any issues or have questions:

1. Check the troubleshooting section above
2. Search existing issues on GitHub
3. Create a new issue with detailed information about your problem

## Changelog

### Version 1.0.0

- Initial release
- Basic authentication with X API
- Post creation interface
- Secure credential storage
- React-based webview GUI

## Acknowledgments

- Built with [Visual Studio Code Extension API](https://code.visualstudio.com/api)
- UI powered by [React](https://reactjs.org/)
- HTTP client: [Axios](https://axios-http.com/)
- Icons and styling inspired by modern design systems
