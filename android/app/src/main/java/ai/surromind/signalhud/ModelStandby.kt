package ai.surromind.signalhud

import android.content.Context
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import java.net.URL
import java.util.UUID
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

object ModelStandby {
    private val handler = Handler(Looper.getMainLooper())
    private var current: Lease? = null
    private var label = "허브 주소를 저장하면 앱 실행 시 자동 예열합니다."
    var observer: ((String) -> Unit)? = null
        set(value) {
            field = value
            value?.invoke(label)
        }
    private fun display(text: String) {
        label = text
        observer?.invoke(text)
    }
    private class Lease(val url: String, val model: String) {
        val key = UUID.randomUUID().toString().replace("-", "")
        fun send(stop: Boolean) {
            thread(name = "HudStandby") {
                val state = runCatching {
                    val c = URL(URL(url), "models").openConnection() as HttpsURLConnection
                    try {
                        c.instanceFollowRedirects = false
                        c.connectTimeout = 4500
                        c.readTimeout = if (stop) 5000 else 45000
                        c.requestMethod = "POST"
                        c.setRequestProperty("x-signal", "1")
                        c.setRequestProperty("Content-Type", "application/json")
                        c.doOutput = true
                        val body = JSONObject().put("session",key).put("id",model).put("release",stop)
                        c.outputStream.use { it.write(body.toString().toByteArray()) }
                        val result = JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                        result.optString("state", "예열 대기")
                    } finally { c.disconnect() }
                }.getOrDefault("허브 예열 연결 확인 필요 · 자동 재시도")
                handler.post { if (current === this) display(state) }
            }
        }
    }

    private val renew = object : Runnable {
        override fun run() {
            val lease = current ?: return
            lease.send(false)
            handler.postDelayed(this, 30000)
        }
    }

    fun start(context: Context): String {
        val prefs = context.getSharedPreferences(MainActivity.PREFS, 0)
        val url = prefs.getString(MainActivity.KEY_URL, "").orEmpty()
        if (!url.startsWith("https://")) return ""
        val id = prefs.getString("primary", "").orEmpty()
        current?.let { if (it.url == url && it.model == id) return it.key }
        finish()
        val lease = Lease(url, id)
        current = lease
        display("인식기 예열 중…")
        renew.run()
        return lease.key
    }

    fun finish() {
        handler.removeCallbacks(renew)
        current?.send(true)
        current = null
    }
}
