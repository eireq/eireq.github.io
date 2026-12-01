// dev stays online-only. the built site registers the worker after load.
export function registerOffline({
  prod = import.meta.env.PROD,
  nav = navigator,
  win = window,
} = {}) {
  if (!prod || !nav?.serviceWorker) return;

  const register = () => {
    nav.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((error) => {
      console.warn("offline cache failed", error);
    });
  };

  if (win.document?.readyState === "complete") register();
  else win.addEventListener("load", register);
}
