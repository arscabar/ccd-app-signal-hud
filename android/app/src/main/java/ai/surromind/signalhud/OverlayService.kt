package ai.surromind.signalhud

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.Message
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.hypot

class OverlayService : Service() {
    private lateinit var wm: WindowManager
    private var orbView: View? = null
    private var panelView: View? = null
    private var webView: WebView? = null
    private var hubUrl: String = ""
    private var orbParams: WindowManager.LayoutParams? = null
    private var panelParams: WindowManager.LayoutParams? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val prefs = getSharedPreferences(MainActivity.PREFS, MODE_PRIVATE)
        hubUrl = intent?.getStringExtra("url") ?: prefs.getString(MainActivity.KEY_URL, "") ?: ""
        startForeground(1, buildNotification())
        if (orbView == null) setupViews()
        else if (hubUrl.isNotEmpty()) webView?.loadUrl(hubUrl)
        return START_STICKY
    }

    private fun buildNotification(): Notification {
        val chId = "signal_hud_overlay"
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(chId, "Signal HUD", NotificationManager.IMPORTANCE_LOW)
            getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        }
        val pi = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )
        return Notification.Builder(this, chId)
            .setContentTitle("Signal HUD 대기 중")
            .setContentText("동그라미를 눌러 HUD를 여세요.")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(pi)
            .build()
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    @SuppressLint("ClickableViewAccessibility", "SetJavaScriptEnabled")
    private fun setupViews() {
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        val overlayType = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY

        val orb = TextView(this).apply {
            text = "S"
            setTextColor(Color.parseColor("#6AF5E6"))
            textSize = 20f
            gravity = Gravity.CENTER
            setBackgroundResource(R.drawable.orb_bg)
        }
        val op = WindowManager.LayoutParams(
            dp(60), dp(60), overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(20)
            y = dp(260)
        }
        var downX = 0f; var downY = 0f; var startX = 0; var startY = 0; var dragged = false
        orb.setOnTouchListener { _, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY
                    startX = op.x; startY = op.y
                    dragged = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = e.rawX - downX; val dy = e.rawY - downY
                    if (!dragged && hypot(dx.toDouble(), dy.toDouble()) > dp(6)) dragged = true
                    if (dragged) {
                        op.x = (startX + dx).toInt()
                        op.y = (startY + dy).toInt()
                        wm.updateViewLayout(orb, op)
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!dragged) showPanel(true)
                    true
                }
                else -> false
            }
        }
        orbParams = op
        orbView = orb
        wm.addView(orb, op)

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#F0081529"))
        }
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(12), dp(6), dp(12), dp(6))
            gravity = Gravity.CENTER_VERTICAL
        }
        val title = TextView(this).apply {
            text = "SIGNAL HUD"
            setTextColor(Color.parseColor("#6AF5E6"))
            textSize = 14f
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val collapseBtn = Button(this).apply {
            text = "동그라미"
            setOnClickListener { showPanel(false) }
        }
        bar.addView(title)
        bar.addView(collapseBtn)

        val wv = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.setSupportMultipleWindows(true)
            addJavascriptInterface(object {
                @JavascriptInterface fun collapse() = post { showPanel(false) }
                @JavascriptInterface fun openUrl(u: String) = openExternal(u)
            }, "SignalAndroid")
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val u = request?.url?.toString() ?: return false
                    if (hubUrl.isNotEmpty() && Uri.parse(u).host != Uri.parse(hubUrl).host) {
                        openExternal(u)
                        return true
                    }
                    return false
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest) {
                    request.grant(request.resources)
                }
                override fun onCreateWindow(view: WebView?, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message?): Boolean {
                    val href = view?.hitTestResult?.extra
                    if (href != null) openExternal(href)
                    return false
                }
            }
            if (hubUrl.isNotEmpty()) loadUrl(hubUrl)
        }
        container.addView(bar)
        container.addView(wv, FrameLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.MATCH_PARENT
        ))

        val pp = WindowManager.LayoutParams(
            resources.displayMetrics.widthPixels - dp(24),
            dp(460),
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            y = dp(18)
        }
        panelParams = pp
        panelView = container
        webView = wv
        container.visibility = View.GONE
        wm.addView(container, pp)
    }

    private fun showPanel(open: Boolean) {
        orbView?.visibility = if (open) View.GONE else View.VISIBLE
        panelView?.visibility = if (open) View.VISIBLE else View.GONE
    }

    private fun openExternal(url: String) {
        if (!url.startsWith("http://") && !url.startsWith("https://")) return
        val i = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        startActivity(i)
    }

    override fun onDestroy() {
        super.onDestroy()
        orbView?.let { wm.removeView(it) }
        panelView?.let { wm.removeView(it) }
        webView?.destroy()
    }
}
