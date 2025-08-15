# 🚀 Kaa Extension Demo Guide

This guide will walk you through testing the Kaa Extension functionality.

## Prerequisites

1. **X Developer Account**: You need a Twitter/X Developer account
2. **API Key**: A Bearer token from the X Developer Portal
3. **VS Code**: Version 1.103.0 or higher

## Getting Your X API Key

1. Go to [developer.twitter.com](https://developer.twitter.com)
2. Sign in with your X account
3. Create a new app or use an existing one
4. Navigate to "Keys and Tokens"
5. Copy your **Bearer Token** (it should start with "Bearer ")

## Testing the Extension

### Step 1: Build and Run

1. Build the extension:

   ```bash
   npm run dev
   ```

2. Press `F5` in VS Code to run the extension in a new Extension Development Host window

### Step 2: Test Authentication

1. In the new Extension Development Host window, open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
2. Type "Kaa: Sign In" and select it
3. Enter your Bearer token when prompted
4. The extension will validate your credentials and sign you in

**Expected Result**: You should see a success message showing your X username.

### Step 3: Test Post Creation

1. Use the Command Palette to run "Kaa: Create Post"
2. A new panel will open with the post interface
3. Type a test post (e.g., "Testing the Kaa Extension from VS Code! 🚀")
4. Click "Post to X" to submit

**Expected Result**:

- The post should be created successfully
- You should see a success message
- The post should appear on your X timeline

### Step 4: Test Character Counter

1. In the post form, type more than 280 characters
2. Observe the character counter behavior:
   - Normal: Black text
   - Warning (≤20 chars left): Orange text  
   - Error (>280 chars): Red text
   - Submit button should be disabled when over limit

### Step 5: Test Sign Out

1. Click the "Sign Out" button in the post interface
2. Confirm the sign out action
3. Try to create a post again

**Expected Result**: You should be prompted to sign in again.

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

### Debug Information

- Check the VS Code Developer Console for any error messages
- Verify that the webview bundle was built successfully
- Ensure all dependencies are installed

## Features Demonstrated

✅ **Authentication Flow**: Secure API key input and validation  
✅ **Post Creation**: Beautiful React-based interface for composing posts  
✅ **Character Counter**: Real-time counting with visual feedback  
✅ **Error Handling**: Graceful handling of API errors and rate limits  
✅ **Security**: Secure storage of credentials using VS Code SecretStorage  
✅ **User Experience**: Modern, responsive UI that integrates with VS Code theme  

## Next Steps

After testing the basic functionality, you can:

1. **Customize the UI**: Modify the React components in `src/webview/components/`
2. **Add Features**: Implement media uploads, post scheduling, etc.
3. **Improve Error Handling**: Add more specific error messages and recovery options
4. **Add Tests**: Create comprehensive test coverage for all components

## Support

If you encounter issues during testing:

1. Check the troubleshooting section above
2. Verify your X API credentials are correct
3. Check the VS Code Developer Console for error messages
4. Ensure all build steps completed successfully
