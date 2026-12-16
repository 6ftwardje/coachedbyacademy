export type VimeoEventData = { seconds?: number; duration?: number };
export type VimeoEventHandler = (data: VimeoEventData) => void;

export type VimeoPlayerInstance = {
  on: (event: string, handler: VimeoEventHandler) => void;
  off: (event: string, handler: VimeoEventHandler) => void;
  setCurrentTime: (seconds: number) => Promise<number>;
};

export type VimeoPlayerConstructor = new (
  iframe: HTMLIFrameElement
) => VimeoPlayerInstance;

type VimeoWindow = Window & {
  Vimeo?: { Player?: VimeoPlayerConstructor };
};

let sdkPromise: Promise<VimeoPlayerConstructor> | null = null;

/** Share the pending script across StrictMode effects, mounts, and players. */
export function loadVimeoPlayerSdk(): Promise<VimeoPlayerConstructor> {
  const playerConstructor = (window as VimeoWindow).Vimeo?.Player;
  if (playerConstructor) return Promise.resolve(playerConstructor);
  if (sdkPromise) return sdkPromise;

  const scriptId = "vimeo-player-api";
  const existing = document.getElementById(scriptId);
  const script = (existing ?? document.createElement("script")) as HTMLScriptElement;
  script.id = scriptId;

  sdkPromise = new Promise<VimeoPlayerConstructor>((resolve, reject) => {
    let timeout: ReturnType<typeof setTimeout>;
    function cleanup() {
      clearTimeout(timeout);
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
    }
    function onLoad() {
      cleanup();
      const Player = (window as VimeoWindow).Vimeo?.Player;
      if (Player) resolve(Player);
      else reject(new Error("De Vimeo-speler kon niet worden gestart."));
    }
    function onError() {
      cleanup();
      reject(new Error("De Vimeo-speler kon niet worden geladen."));
    }
    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);
    // A pre-existing script may already have failed before this caller mounted.
    timeout = setTimeout(onError, 15000);
    if (!existing) {
      script.src = "https://player.vimeo.com/api/player.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }).catch((error: unknown) => {
    sdkPromise = null;
    script.remove();
    throw error;
  });

  return sdkPromise;
}
