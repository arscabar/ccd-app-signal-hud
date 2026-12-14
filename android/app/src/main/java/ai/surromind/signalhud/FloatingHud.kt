package ai.surromind.signalhud

import android.graphics.PixelFormat
import android.net.Uri
import android.view.*
import android.view.WindowManager.LayoutParams as Params
import android.webkit.*

class FloatingHud(val service: OverlayService, url: String, wake: String, stop: String) {
    val web = WebView(service)
    private val wm = service.getSystemService(WindowManager::class.java)
    private val hub = Uri.parse(url)
    private val origin = org.json.JSONObject.quote("https://" + hub.host +
        (if (hub.port in listOf(-1, 443)) "" else ":" + hub.port))
    private var waiting = 0
    private val flags = Params.FLAG_NOT_TOUCH_MODAL or Params.FLAG_WATCH_OUTSIDE_TOUCH
    private fun dp(n: Int) = (n * service.resources.displayMetrics.density).toInt()
    val showOrb = service.getSharedPreferences(MainActivity.PREFS, 0).getBoolean("showOrb", false)
    val session = ModelStandby.start(service)
    private val size = if (showOrb) dp(78) else 1
    private var x = dp(16)
    private var y = dp(210)
    private var open = false
    val expanded get() = open
    private var closed = false
    private val layout = Params(size, size, Params.TYPE_APPLICATION_OVERLAY,
        flags or Params.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT)

    init {
        layout.softInputMode = Params.SOFT_INPUT_ADJUST_RESIZE
        position()
        web.configureHud(this, url, wake, stop)
        wm.addView(web, layout)
    }

    private fun position() {
        layout.gravity = if (open) Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL else Gravity.TOP or Gravity.START
        layout.x = if (open) 0 else x
        layout.y = if (open) dp(28) else y
        layout.width = if (open) minOf(dp(470), service.resources.displayMetrics.widthPixels - dp(16)) else size
        layout.height = if (open) dp(346) else size
        layout.flags = when {
            open -> flags
            showOrb -> flags or Params.FLAG_NOT_FOCUSABLE
            else -> Params.FLAG_NOT_FOCUSABLE or Params.FLAG_NOT_TOUCHABLE
        }
    }

    fun update(show: Boolean, dx: Int = 0, dy: Int = 0) {
        if (closed) return
        open = show
        val metrics = service.resources.displayMetrics
        x = (x + dx).coerceIn(0, maxOf(0, metrics.widthPixels - size))
        y = (y + dy).coerceIn(0, maxOf(0, metrics.heightPixels - size))
        position()
        wm.updateViewLayout(web, layout)
        if (!open) web.clearFocus()
    }

    fun toggle(show: Boolean) {
        if (closed) return
        update(show)
        syncPanel(true)
    }

    fun syncPanel(retry: Boolean = false) {
        if (closed) return
        web.evaluateJavascript("window.hudPanel?.($open)") { result ->
            if (retry && open && result != "true" && !closed) {
                android.widget.Toast.makeText(service, "음성 화면 연결 중 · 다시 불러옵니다",
                    android.widget.Toast.LENGTH_SHORT).show()
                web.reload()
            }
        }
    }

    fun send(data: String) {
        if (closed || waiting >= 6) return
        val current = web.url?.let { Uri.parse(it) } ?: return
        if (current.scheme != "https" || !current.authority.equals(hub.authority, true)) return
        // Only the top-level document on the configured origin receives microphone frames.
        waiting++
        web.evaluateJavascript("location.origin === $origin && window.hudFrame?.('$data')") {
            waiting--
        }
    }

    fun close() {
        closed = true
        wm.removeView(web)
        web.destroy()
    }
}
