let loader: Promise<void> | null = null;

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-gsi]");
    if (existing) {
      if (window.google?.accounts?.oauth2) return resolve();
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Google sign-in could not load.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.gsi = "true";
    script.onload = () => resolve();
    script.onerror = () => {
      loader = null;
      reject(new Error("Google sign-in could not load. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
}

export function loadGoogleIdentity(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!loader) loader = loadScript();
  return loader;
}

/**
 * Opens the real Google account chooser and resolves with an OAuth access token
 * that the Adom API verifies against Google before creating a session.
 */
export async function requestGoogleAccessToken(clientId: string): Promise<string> {
  await loadGoogleIdentity();

  return new Promise<string>((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error("Google sign-in is unavailable in this browser."));
      return;
    }

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      callback: (response) => {
        if (response.access_token) {
          resolve(response.access_token);
          return;
        }
        reject(new Error(response.error_description || "Google sign-in was cancelled."));
      },
      error_callback: (error) => {
        reject(
          new Error(
            error?.type === "popup_closed"
              ? "Google sign-in was closed before finishing."
              : error?.message || "Google sign-in was cancelled.",
          ),
        );
      },
    });

    client.requestAccessToken({ prompt: "select_account" });
  });
}
