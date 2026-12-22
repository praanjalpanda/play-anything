package io.github.praanjalpanda.playanything;

import android.app.Activity;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Bundle;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;

public class MainActivity extends Activity {
  // Saved games are tied to this address, so changing it wipes everyone's progress
  private static final String HOST = "play-anything.app.internal";
  private WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.ink));
    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setMediaPlaybackRequiresUserGesture(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        return HOST.equals(request.getUrl().getHost()) ? open(request.getUrl().getPath()) : null;
      }
      @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        if (HOST.equals(request.getUrl().getHost())) return false;
        startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
        return true;
      }
    });
    setContentView(web);
    web.loadUrl("https://" + HOST + "/");
  }

  private WebResourceResponse open(String path) {
    String file = path.endsWith("/") ? path + "index.html" : path;
    String ext = file.substring(file.lastIndexOf('.') + 1), type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
    if (ext.equals("js")) type = "text/javascript";
    boolean text = type != null && (type.startsWith("text/") || type.endsWith("svg+xml"));
    try {
      return new WebResourceResponse(type, text ? "utf-8" : null, getAssets().open("site" + file));
    } catch (IOException missing) {
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
    }
  }

  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack();
    else super.onBackPressed();
  }

  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
