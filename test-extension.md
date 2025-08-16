# 🧪 Testing the Kaa Extension

## Quick Test Steps

1. **Build the Extension**

   ```bash
   npm run dev
   ```

2. **Run in Development Mode**
   - Press `F5` in VS Code
   - A new Extension Development Host window will open
   - You should see: "Kaa - Kaa Extension is now active! Use Command Palette to get started."

3. **Test Commands**
   - Open Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
   - Type "Kaa" to see available commands:
     - `Kaa: Sign In`
     - `Kaa: Create Post`
     - `Kaa: Sign Out`

4. **Test Sign In**
   - Run "Kaa: Sign In"
   - Enter a test API key (should start with "Bearer ")
   - Should show validation error (expected without real API key)

5. **Test Post Creation**
   - Run "Kaa: Create Post"
   - Should show "You need to sign in to X first" message
   - Click "Sign In" to test the flow

## Expected Behavior

✅ **Extension Activates**: Welcome message appears  
✅ **Commands Available**: All three commands show in Command Palette  
✅ **Authentication Flow**: Sign in prompts for API key  
✅ **Post Interface**: Create Post opens webview panel  
✅ **Error Handling**: Graceful handling of invalid states

## Troubleshooting

If commands don't appear:

- Check the Developer Console for errors
- Verify `npm run dev` completed successfully
- Ensure you're in the Extension Development Host window
- Check that the extension activated (welcome message)

## Next Steps

Once basic functionality is confirmed:

1. Get a real X API key from developer.twitter.com
2. Test full authentication flow
3. Test actual post creation
4. Test sign out functionality
