export class URLShareManager {
  constructor({ getSnapshot, applySnapshot }) {
    this.getSnapshot = getSnapshot;
    this.applySnapshot = applySnapshot;
  }

  generateShareURL() {
    const snap = this.getSnapshot();
    // Strip tileImage data (too large for URLs)
    for (const key of Object.keys(snap.surfaceConfigs || {})) {
      delete snap.surfaceConfigs[key].tileImageSrc;
    }
    const json = JSON.stringify(snap);
    const encoded = btoa(unescape(encodeURIComponent(json)));
    const url = new URL(window.location.href);
    url.searchParams.set("s", encoded);
    url.hash = "";
    return url.toString();
  }

  loadFromURL() {
    const param = new URLSearchParams(window.location.search).get("s");
    if (!param) return false;
    try {
      const json = decodeURIComponent(escape(atob(param)));
      this.applySnapshot(JSON.parse(json));
      window.history.replaceState({}, "", window.location.pathname);
      return true;
    } catch (e) {
      console.error("URL state load failed:", e);
      return false;
    }
  }

  async copyToClipboard() {
    const url = this.generateShareURL();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    return true;
  }
}
