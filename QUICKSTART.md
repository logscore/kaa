# 🚀 Quick Start Guide

Get the Kaatension running in under 5 minutes!

## Prerequisites

- Node.js 18+ and npm
- VS Code 1.103.0+
- X Developer Account with API key

## 1. Install Dependencies

```bash
npm install
```

## 2. Build the Extension

```bash
npm run dev
```

## 3. Run in Development Mode

1. Press `F5` in VS Code
2. A new Extension Development Host window will open
3. The extension is now active!

## 4. Test the Extension

1. **Sign In**: `Ctrl+Shift+P` → "Kaa: Sign In"
2. **Create Post**: `Ctrl+Shift+P` → "Kaa: Create Post"
3. **Sign Out**: Use the button in the post interface

## Commands Available

- `kaa.signIn` - Authenticate with X API
- `kaa.createPost` - Open post creation interface  
- `kaa.signOut` - Clear stored credentials

## Project Structure

```
src/
├── extension.ts          # Main extension logic
├── services/            # Business logic
├── types/               # TypeScript definitions
└── webview/            # React components
```

## Development Commands

```bash
npm run compile          # Compile TypeScript
npm run webview          # Build webview bundle
npm run webview-watch    # Watch mode for webview
npm run dev              # Full build (compile + webview)
npm run lint             # Run ESLint
npm test                 # Run tests
```

## Need Help?

- Check the [demo guide](demo.md) for detailed testing steps
- Read the [full README](README.md) for comprehensive documentation
- Look at the [troubleshooting section](README.md#troubleshooting)

## Next Steps

1. Customize the UI in `src/webview/components/`
2. Add new features to the services
3. Implement additional X API endpoints
4. Add comprehensive test coverage

Happy coding! 🎉
