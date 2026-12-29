"use strict";

const GameAds = (() => {
  const config = document.querySelector('meta[name="adsense-h5-client"]');
  const client = config?.content.trim() || "";
  const test = config?.dataset.test === "on";
  let ready = false;

  if (/^ca-pub-\d{16}$/.test(client) && (location.protocol === "https:" || (test && location.protocol === "http:"))) {
    window.adsbygoogle ||= [];
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.adClient = client;
    script.dataset.adFrequencyHint = "120s";
    if (test) script.dataset.adbreakTest = "on";
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
    window.adsbygoogle.push({ preloadAdBreaks: "on", onReady: () => { ready = true; } });
    document.head.append(script);
  }

  return {
    sound(enabled) {
      if (!ready) return;
      try {
        window.adsbygoogle.push({ sound: enabled ? "on" : "off" });
      } catch {
        // Audio controls also work when the ad API is unavailable.
      }
    },
    nextStage(onDone) {
      if (!ready) return onDone();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        onDone();
      };
      // Fall through if the SDK never starts an ad or invokes its callback.
      const timeout = setTimeout(finish, 1800);
      try {
        window.adsbygoogle.push({
          type: "next",
          name: "between-stages",
          beforeAd: () => clearTimeout(timeout),
          adBreakDone: finish,
        });
      } catch {
        finish();
      }
    },
  };
})();
