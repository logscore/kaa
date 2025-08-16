// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import { AuthService } from "./services/authService";

let pendingAuthResolve: ((code: string) => void) | null = null;

export function setPendingAuthResolver(resolver: (code: string) => void) {
  pendingAuthResolve = resolver;
}

class KaaSidebarViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "kaaView";
  private _view?: vscode.WebviewView;
  private _authService: AuthService;
  private _context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext, authService: AuthService) {
    this._context = context;
    this._authService = authService;
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    this._view = webviewView;
    console.log("KaaSidebarViewProvider: resolveWebviewView called.");
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this._context.extensionUri, "out", "webview"),
      ],
    };
    const webviewContent = getWebviewContent(
      webviewView.webview,
      this._context.extensionUri,
    );
    webviewView.webview.html = webviewContent;
    console.log("KaaSidebarViewProvider: Webview HTML set.");
    webviewView.webview.onDidReceiveMessage(async (message) => {
      try {
        await handleWebviewMessage(
          message,
          webviewView.webview,
          this._authService,
        );
      } catch (error) {
        console.error("Error handling webview message:", error);
        webviewView.webview.postMessage({
          type: "postError",
          error: "An unexpected error occurred.",
        });
      }
    });
  }
}

export function activate(context: vscode.ExtensionContext) {
  try {
    // Register sidebar view provider FIRST
    const kaaSidebarProvider = new KaaSidebarViewProvider(
      context,
      new AuthService(context),
    );
    context.subscriptions.push(
      vscode.window.registerWebviewViewProvider(
        KaaSidebarViewProvider.viewType,
        kaaSidebarProvider,
      ),
    );

    console.log("Kaa - Extension is now active!");
    vscode.window.showInformationMessage("Kaa Extension is now active!");

    // Initialize services
    const authService = new AuthService(context);
    console.log("AuthService initialized successfully");

    // Register commands
    const signInCommand = vscode.commands.registerCommand(
      "logscore.kaa.signIn",
      async () => {
        try {
          // Check if already authenticated
          const isAuthenticated = await authService.isAuthenticated();
          if (isAuthenticated) {
            const user = await authService.getCurrentUser();
            vscode.window.showInformationMessage(
              `Already signed in as @${user?.username}. Use "Kaa: Sign Out" to sign out first.`,
            );
            return;
          }

          // Start OAuth 2.0 sign-in flow
          await vscode.window.withProgress(
            {
              location: vscode.ProgressLocation.Notification,
              title: "Signing in to X... (OAuth 2.0)",
              cancellable: false,
            },
            async (progress) => {
              progress.report({ increment: 0 });
              try {
                const user = await authService.signIn();
                progress.report({ increment: 100 });
                vscode.window.showInformationMessage(
                  `Successfully signed in as @${user.username}!`,
                );
                // Refresh the webview to show authenticated state
                vscode.commands.executeCommand("logscore.kaa.createPost");
              } catch (error) {
                const errorMessage =
                  error instanceof Error ? error.message : "Failed to sign in";
                vscode.window.showErrorMessage(
                  `Sign in failed: ${errorMessage}`,
                );
              }
            },
          );
        } catch (error) {
          console.error("Error in sign in command:", error);
          vscode.window.showErrorMessage(
            "An unexpected error occurred during sign in.",
          );
        }
      },
    );

    const createPostCommand = vscode.commands.registerCommand(
      "logscore.kaa.createPost",
      async () => {
        // Instead of opening a new panel, reveal the sidebar view
        try {
          // Check authentication
          const isAuthenticated = await authService.isAuthenticated();
          if (!isAuthenticated) {
            const signIn = "Sign In";
            const result = await vscode.window.showErrorMessage(
              "You need to sign in to X first.",
              signIn,
            );
            if (result === signIn) {
              vscode.commands.executeCommand("logscore.kaa.signIn");
            }
            return;
          }
          // Reveal the Kaa sidebar view
          await vscode.commands.executeCommand(
            "workbench.view.extension.kaaSidebar",
          );
          await vscode.commands.executeCommand("kaaView.focus");
        } catch (error) {
          console.error("Error revealing Kaa sidebar view:", error);
          vscode.window.showErrorMessage("Failed to open Kaa sidebar view.");
        }
      },
    );

    const signOutCommand = vscode.commands.registerCommand(
      "logscore.kaa.signOut",
      async () => {
        try {
          const isAuthenticated = await authService.isAuthenticated();
          if (!isAuthenticated) {
            vscode.window.showInformationMessage(
              "You are not currently signed in.",
            );
            return;
          }

          const user = await authService.getCurrentUser();
          const confirm = "Yes, Sign Out";
          const result = await vscode.window.showWarningMessage(
            `Are you sure you want to sign out of @${user?.username}?`,
            { modal: true },
            confirm,
          );

          if (result === confirm) {
            await authService.signOut();
            vscode.window.showInformationMessage("Successfully signed out.");
          }
        } catch (error) {
          console.error("Error in sign out command:", error);
          vscode.window.showErrorMessage(
            "Failed to sign out. Please try again.",
          );
        }
      },
    );

    // Add commands to subscriptions
    context.subscriptions.push(
      signInCommand,
      createPostCommand,
      signOutCommand,
    );
    context.subscriptions.push(
      vscode.window.registerUriHandler({
        handleUri: (uri: vscode.Uri) => {
          // Example: vscode://logscore.kaa/callback?code=...&state=...
          const params = new URLSearchParams(uri.query);
          const code = params.get("code");
          // Optionally, validate state here
          if (code && pendingAuthResolve) {
            pendingAuthResolve(code);
            pendingAuthResolve = null;
          }
          // Ensure nothing is returned
        },
      }),
    );

    // Show welcome message
    vscode.window.showInformationMessage(
      "Kaa Extension is now active! Use Command Palette to get started.",
    );
    console.log("All commands registered successfully");
  } catch (error) {
    console.error("Error in activate function:", error);
    vscode.window.showErrorMessage(
      "Failed to initialize Kaa Extension. Please check the debug console.",
    );
  }
}

export function deactivate() {
  // Clean up if needed
}

function getWebviewContent(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
): string {
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "out", "webview", "index.js"),
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kaa - Kaa</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .header h1 {
            margin: 0;
            color: var(--vscode-textLink-foreground);
        }
        .post-form {
            background: var(--vscode-input-background);
            border: 1px solid var(--vscode-input-border);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .form-group {
            margin-bottom: 20px;
        }
        .form-group label {
            display: block;
            margin-bottom: 8px;
            font-weight: 500;
        }
        .form-group textarea {
            width: 100%;
            min-height: 120px;
            padding: 12px;
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            font-family: inherit;
            font-size: 14px;
            resize: vertical;
            box-sizing: border-box;
        }
        .form-group textarea:focus {
            outline: none;
            border-color: var(--vscode-focusBorder);
        }
        .char-count {
            text-align: right;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 4px;
        }
        .char-count.warning {
            color: #f39c12;
        }
        .char-count.error {
            color: #e74c3c;
        }
        .submit-btn {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 12px 24px;
            border-radius: 4px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: background-color 0.2s;
        }
        .submit-btn:hover {
            background: var(--vscode-button-hoverBackground);
        }
        .submit-btn:disabled {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            cursor: not-allowed;
        }
        .status {
            margin-top: 20px;
            padding: 12px;
            border-radius: 4px;
            font-size: 14px;
        }
        .status.success {
            background: var(--vscode-notificationsInfoBackground);
            color: var(--vscode-notificationsInfoForeground);
            border: 1px solid var(--vscode-notificationsInfoBorder);
        }
        .status.error {
            background: var(--vscode-notificationsErrorBackground);
            color: var(--vscode-notificationsErrorForeground);
            border: 1px solid var(--vscode-notificationsErrorBorder);
        }
        .auth-info {
            text-align: center;
            padding: 20px;
            background: var(--vscode-input-background);
            border: 1px solid var(--vscode-input-border);
            border-radius: 8px;
        }
        .sign-out-btn {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            font-size: 12px;
            cursor: pointer;
            margin-top: 10px;
        }
        .sign-out-btn:hover {
            background: var(--vscode-button-secondaryHoverBackground);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🐦 Kaa - Kaa</h1>
            <p>Share your thoughts directly from VS Code</p>
        </div>
        
        <div id="app">
            <div class="auth-info">
                <p>Loading...</p>
            </div>
        </div>
    </div>

    <script src="${scriptUri}"></script>
</body>
</html>`;
}

async function handleWebviewMessage(
  message: any,
  webview: vscode.Webview,
  authService: AuthService,
): Promise<void> {
  switch (message.type) {
    case "createPost":
      await handleCreatePost(message.payload, webview, authService);
      break;
    case "signOut":
      await handleSignOut(webview, authService);
      break;
    case "getAuthState":
      await handleGetAuthState(webview, authService);
      break;
    default:
      console.warn("Unknown message type:", message.type);
  }
}

async function handleCreatePost(
  payload: { text: string },
  webview: vscode.Webview,
  authService: AuthService,
): Promise<void> {
  try {
    const accessToken = await authService.getAccessToken();
    if (!accessToken) {
      throw new Error("Not authenticated. Please sign in first.");
    }
    // Import the API service dynamically to avoid circular dependencies
    const { XApiService } = await import("./services/xApiService.js");
    const apiService = new XApiService(accessToken);
    const response = await apiService.createPost(payload.text);
    webview.postMessage({
      type: "postCreated",
      payload: response,
    });
    vscode.window.showInformationMessage("Post created successfully!");
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Failed to create post.";
    webview.postMessage({
      type: "postError",
      error: errorMessage,
    });
  }
}

async function handleSignOut(
  webview: vscode.Webview,
  authService: AuthService,
): Promise<void> {
  try {
    await authService.signOut();
    webview.postMessage({
      type: "signOutSuccess",
    });
    vscode.window.showInformationMessage("Signed out successfully.");
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Failed to sign out.";
    webview.postMessage({
      type: "postError",
      error: errorMessage,
    });
  }
}

async function handleGetAuthState(
  webview: vscode.Webview,
  authService: AuthService,
): Promise<void> {
  try {
    const authState = await authService.getAuthenticationState();
    webview.postMessage({
      type: "authState",
      payload: authState,
    });
  } catch (error) {
    console.error("Error getting auth state:", error);
    webview.postMessage({
      type: "authState",
      payload: { isAuthenticated: false },
    });
  }
}
