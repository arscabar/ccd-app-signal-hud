package ai.surromind.signalhud

import android.app.*
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build

class OverlayService : Service() {
    companion object { var running = false }
    private var overlay: FloatingHud? = null
    private var audio: VoiceInput? = null
    override fun onBind(intent: Intent?) = null

    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        if (intent?.action == "stop") {
            stopSelf()
            return START_NOT_STICKY
        }
        if (intent?.action == "open") {
            overlay?.toggle(true) ?: stopSelf()
            return START_NOT_STICKY
        }
        val prefs = getSharedPreferences(MainActivity.PREFS, MODE_PRIVATE)
        val url = prefs.getString(MainActivity.KEY_URL, "").orEmpty()
        val wake = prefs.getString("wake", "").orEmpty().ifBlank { "시그널" }
        val stop = prefs.getString("stop", "").orEmpty().ifBlank { "그만, 바이바이" }
        val channel = "signal_voice"
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(channel, "Signal HUD 음성 대기", NotificationManager.IMPORTANCE_LOW))
        val end = PendingIntent.getService(this, 1,
            Intent(this, OverlayService::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
        val show = PendingIntent.getService(this, 2,
            Intent(this, OverlayService::class.java).setAction("open"), PendingIntent.FLAG_IMMUTABLE)
        val note = Notification.Builder(this, channel)
            .setContentTitle("Signal HUD · 상시 마이크")
            .setContentText("호출 “$wake” · 접기 “$stop” · 음성은 허브에서 인식")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .setContentIntent(PendingIntent.getActivity(this, 0,
                Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            .addAction(Notification.Action.Builder(null, "대화 열기", show).build())
            .addAction(Notification.Action.Builder(null, "마이크 중지", end).build())
            .build()
        if (Build.VERSION.SDK_INT >= 30)
            startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        else startForeground(1, note)
        release()
        running = true
        overlay = FloatingHud(this, url, wake, stop)
        return START_NOT_STICKY
    }

    fun listen(hud: FloatingHud) {
        if (hud !== overlay || audio != null) return
        audio = VoiceInput(hud)
    }

    private fun release() {
        audio?.close()
        audio = null
        overlay?.close()
        overlay = null
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        ModelStandby.finish()
        stopSelf()
    }

    override fun onDestroy() {
        running = false
        release()
        super.onDestroy()
    }
}
