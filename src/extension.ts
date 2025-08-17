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

  public refreshWebview() {
    if (this._view) {
      this._view.webview.postMessage({ type: "refresh" });
    }
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this._context.extensionUri, "out", "webview"),
        vscode.Uri.joinPath(this._context.extensionUri, "media"),
      ],
    };
    const webviewContent = getWebviewContent(
      webviewView.webview,
      this._context.extensionUri
    );
    webviewView.webview.html = webviewContent;
    webviewView.webview.onDidReceiveMessage(async (message) => {
      try {
        await handleWebviewMessage(
          message,
          webviewView.webview,
          this._authService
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
    const authService = new AuthService(context);

    const updateAuthContext = async () => {
      const isAuthenticated = await authService.isAuthenticated();
      vscode.commands.executeCommand(
        "setContext",
        "kaa.isAuthenticated",
        isAuthenticated
      );
    };

    const kaaSidebarProvider = new KaaSidebarViewProvider(context, authService);
    context.subscriptions.push(
      vscode.window.registerWebviewViewProvider(
        KaaSidebarViewProvider.viewType,
        kaaSidebarProvider
      )
    );

    updateAuthContext();

    const signInCommand = vscode.commands.registerCommand(
      "logscore.kaa.signIn",
      async () => {
        try {
          const isAuthenticated = await authService.isAuthenticated();
          if (isAuthenticated) {
            const user = await authService.getCurrentUser();
            vscode.window.showInformationMessage(
              `Already signed in as @${user?.username}. Use "Kaa: Sign Out" to sign out first.`
            );
            return;
          }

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
                  `Successfully signed in as @${user?.username}!`
                );
                await updateAuthContext();
                kaaSidebarProvider.refreshWebview();
                vscode.commands.executeCommand("logscore.kaa.createPost");
              } catch (error) {
                const errorMessage =
                  error instanceof Error ? error.message : "Failed to sign in";
                vscode.window.showErrorMessage(
                  `Sign in failed: ${errorMessage}`
                );
              }
            }
          );
        } catch (error) {
          console.error("Error in sign in command:", error);
          vscode.window.showErrorMessage(
            "An unexpected error occurred during sign in."
          );
        }
      }
    );

    const createPostCommand = vscode.commands.registerCommand(
      "logscore.kaa.createPost",
      async () => {
        try {
          const isAuthenticated = await authService.isAuthenticated();
          if (!isAuthenticated) {
            const signIn = "Sign In";
            const result = await vscode.window.showErrorMessage(
              "You need to sign in to X first.",
              signIn
            );
            if (result === signIn) {
              vscode.commands.executeCommand("logscore.kaa.signIn");
            }
            return;
          }
          await vscode.commands.executeCommand(
            "workbench.view.extension.kaaSidebar"
          );
          await vscode.commands.executeCommand("kaaView.focus");
        } catch (error) {
          console.error("Error revealing Kaa sidebar view:", error);
          vscode.window.showErrorMessage("Failed to open Kaa sidebar view.");
        }
      }
    );

    const signOutCommand = vscode.commands.registerCommand(
      "logscore.kaa.signOut",
      async () => {
        try {
          const isAuthenticated = await authService.isAuthenticated();
          if (!isAuthenticated) {
            vscode.window.showInformationMessage(
              "You are not currently signed in."
            );
            return;
          }

          const user = await authService.getCurrentUser();
          const confirm = "Yes, Sign Out";
          const result = await vscode.window.showWarningMessage(
            `Are you sure you want to sign out of @${user?.username}?`,
            { modal: true },
            confirm
          );

          if (result === confirm) {
            await authService.signOut();
            vscode.window.showInformationMessage("Successfully signed out.");
            await updateAuthContext();
            kaaSidebarProvider.refreshWebview();
          }
        } catch (error) {
          console.error("Error in sign out command:", error);
          vscode.window.showErrorMessage(
            "Failed to sign out. Please try again."
          );
        }
      }
    );

    const addClientIdCommand = vscode.commands.registerCommand(
      "logscore.kaa.addClientId",
      async () => {
        try {
          if (await context.secrets.get("KaaOauthClientId")) {
            vscode.window.showInformationMessage(
              'Client ID already set. If you mean to rotate the ID, use the "Kaa: Rotate Client ID" command.'
            );
            return;
          }
          const user_client_id = await vscode.window.showInputBox({
            placeHolder: "Add Client ID",
            prompt: "Enter your OAuth Client ID",
            validateInput: (value) => {
              if (!value.trim()) {
                return "Client ID cannot be empty.";
              }
              return null;
            },
          });
          if (!user_client_id) {
            vscode.window.showInformationMessage("Client ID input cancelled.");
            return;
          }
          await context.secrets.store(
            "KaaOauthClientId",
            user_client_id.trim()
          );
          const client_id = await context.secrets.get("KaaOauthClientId");
          if (client_id) {
            vscode.window.showInformationMessage(
              "Client ID added: ",
              client_id
            );
          } else {
            vscode.window.showInformationMessage("Client ID failed to add");
          }
        } catch (error) {
          console.error("Error adding client ID:", error);
          vscode.window.showErrorMessage("Failed to add client ID.");
          return;
        }
      }
    );

    const rotateClientId = vscode.commands.registerCommand(
      "logscore.kaa.rotateClientId",
      async () => {
        const old_client_id = await context.secrets.get("KaaOauthClientId");
        if (!old_client_id) {
          vscode.window.showInformationMessage(
            'Client ID is not set.\nPlease run the "Kaa: Add Client ID" command to set the client ID.'
          );
          return;
        }

        try {
          const user_client_id = await vscode.window.showInputBox({
            placeHolder: "Rotate Client ID",
            prompt: "Enter your new OAuth Client ID",
            validateInput: (value) => {
              if (!value.trim()) {
                return "Client ID cannot be empty.";
              }
              return null;
            },
          });

          if (!user_client_id) {
            vscode.window.showInformationMessage("Client ID input cancelled.");
            return;
          } else if (user_client_id.trim() === old_client_id) {
            vscode.window.showInformationMessage(
              "New client ID cannot match the old client ID"
            );
            return;
          }

          await context.secrets.delete("KaaOauthClientId");
          await context.secrets.store(
            "KaaOauthClientId",
            user_client_id.trim()
          );

          vscode.window.showInformationMessage(
            "Client ID rotated successfully"
          );
        } catch (error) {
          console.error("Error rotating client ID:", error);
          vscode.window.showErrorMessage("Failed to rotate client ID.");
          return;
        }
      }
    );

    context.subscriptions.push(
      signInCommand,
      createPostCommand,
      signOutCommand,
      addClientIdCommand,
      rotateClientId
    );

    context.subscriptions.push(
      vscode.window.registerUriHandler({
        handleUri: (uri: vscode.Uri) => {
          const params = new URLSearchParams(uri.query);
          const code = params.get("code");
          if (code && pendingAuthResolve) {
            pendingAuthResolve(code);
            pendingAuthResolve = null;
          }
        },
      })
    );
  } catch (error) {
    console.error("Error in activate function:", error);
    vscode.window.showErrorMessage(
      "Failed to initialize Kaa Extension. Please check the debug console."
    );
  }
}

function getWebviewContent(
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): string {
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "out", "webview", "index.js")
  );
  const styleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "out", "webview", "styles.css")
  );
  const logoUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "media", "logo.svg")
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kaa - Yap and Ship</title>
    <link href="${styleUri}" rel="stylesheet" />
</head>
<body>
    <div id="app" data-logo-uri="${logoUri}"></div>
    <script src="${scriptUri}"></script>
</body>
</html>`;
}

async function handleWebviewMessage(
  message: any,
  webview: vscode.Webview,
  authService: AuthService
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
    case "signIn":
      vscode.commands.executeCommand("logscore.kaa.signIn");
      break;
    default:
      console.warn("Unknown message type:", message.type);
  }
}

async function handleCreatePost(
  payload: { text: string; media?: string },
  webview: vscode.Webview,
  authService: AuthService
): Promise<void> {
  try {
    const accessToken = await authService.getAccessToken();
    if (!accessToken) {
      throw new Error("Not authenticated. Please sign in first.");
    }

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
  authService: AuthService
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
  authService: AuthService
): Promise<void> {
  try {
    const authState = await authService.getAuthenticationState();
    if (authState.isAuthenticated) {
      const user = await authService.getCurrentUser();
      webview.postMessage({
        type: "authState",
        payload: { ...authState, user },
      });
    } else {
      webview.postMessage({
        type: "authState",
        payload: { isAuthenticated: false },
      });
    }
  } catch (error) {
    console.error("Error getting auth state:", error);
    webview.postMessage({
      type: "authState",
      payload: { isAuthenticated: false },
    });
  }
}
