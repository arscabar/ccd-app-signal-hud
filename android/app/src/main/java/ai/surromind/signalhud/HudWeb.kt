package ai.surromind.signalhud

import android.annotation.SuppressLint
import android.graphics.Color
import android.net.Uri
import android.webkit.*
import android.widget.Toast
import org.json.JSONObject

@SuppressLint("SetJavaScriptEnabled")
fun WebView.configureHud(hud: FloatingHud, url: String, wake: String, stop: String) {
    val hub = Uri.parse(url)
    val preferences = context.getSharedPreferences(MainActivity.PREFS, 0)
    val prefs = JSONObject().put("session", hud.session).put("showOrb", hud.showOrb)
        .put("primary", preferences.getString("primary", ""))
        .put("secondary", preferences.getString("secondary", "")).put("wake", wake).put("stop", stop)
    setBackgroundColor(Color.TRANSPARENT)
    settings.cacheMode = WebSettings.LOAD_NO_CACHE
    settings.javaScriptEnabled = true
    settings.domStorageEnabled = true
    settings.mediaPlaybackRequiresUserGesture = false
    isVerticalScrollBarEnabled = false
    isHorizontalScrollBarEnabled = false
    overScrollMode = WebView.OVER_SCROLL_NEVER
    addJavascriptInterface(object {
        @JavascriptInterface fun ready() { post { hud.service.listen(hud) } }
        @JavascriptInterface fun expand(show: Boolean) { post { hud.update(show) } }
    }, "SignalAndroid")
    webViewClient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) =
            r.isForMainFrame && (r.url.scheme != "https" || r.url.authority != hub.authority)

        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? {
            if (r.url.scheme != "https" || r.url.authority != hub.authority) return null
            return when (r.url.lastPathSegment) {
                "pilot.mjs" -> {
                    val js = context.assets.open("ambient.mjs").bufferedReader().use { it.readText() }
                    WebResourceResponse("application/javascript", "utf-8",
                        ("const config = $prefs;\n" + js).byteInputStream())
                }
                "pronounce.mjs", "hud-speech.mjs" -> WebResourceResponse("application/javascript", "utf-8", context.assets.open(r.url.lastPathSegment!!))
                "pilot.css" -> WebResourceResponse("text/css", "utf-8", context.assets.open("panel.css"))
                else -> null
            }
        }
        override fun onPageFinished(v: WebView, address: String) {
            v.evaluateJavascript("document.body?.classList.contains('ambient')") {
                if (it == "true") hud.syncPanel()
                else Toast.makeText(context, "Signal HUD 연결 주소와 접속 상태를 확인하세요.", Toast.LENGTH_LONG).show()
            }
        }
    }
    installGestures(hud)
    loadUrl(url)
}
