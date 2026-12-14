package ai.surromind.signalhud

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {
    companion object {
        const val PREFS = "signal_hud_prefs"
        const val KEY_URL = "hub_url"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        ModelStandby.start(this)

        val prefs = getSharedPreferences(PREFS, MODE_PRIVATE)
        val showOrb = findViewById<android.widget.CheckBox>(R.id.showOrb)
        showOrb.isChecked = prefs.getBoolean("showOrb", false)
        val wake = findViewById<EditText>(R.id.wake)
        val stop = findViewById<EditText>(R.id.stopWord)
        wake.setText(prefs.getString("wake", ""))
        stop.setText(prefs.getString("stop", ""))
        val urlInput = findViewById<EditText>(R.id.urlInput)
        urlInput.setText(prefs.getString(KEY_URL, "") ?: "")

        val primary = ModelPicker(this, urlInput, R.id.primary, "primary", "기본 인식기", "자동 (GPU 서버 우선)")
        val secondary = ModelPicker(this, urlInput, R.id.secondary, "secondary", "외국어 호출 보조", "사용 안 함")
        findViewById<Button>(R.id.btnOverlayPerm).setOnClickListener {
            if (!Settings.canDrawOverlays(this)) {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:$packageName")
                )
                startActivity(intent)
            } else {
                Toast.makeText(this, "이미 다른 앱 위에 표시 권한이 허용되어 있습니다.", Toast.LENGTH_SHORT).show()
            }
        }

        findViewById<Button>(R.id.btnMicPerm).setOnClickListener {
            val perms = mutableListOf(Manifest.permission.RECORD_AUDIO)
            if (Build.VERSION.SDK_INT >= 33) {
                perms.add(Manifest.permission.POST_NOTIFICATIONS)
            }
            ActivityCompat.requestPermissions(this, perms.toTypedArray(), 100)
        }

        findViewById<Button>(R.id.btnStart).setOnClickListener {
            val url = urlInput.text.toString().trim()
            if (!url.startsWith("https://") || Uri.parse(url).host.isNullOrBlank()) {
                Toast.makeText(this, "마이크용 HTTPS 주소를 입력하세요.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            if (!Settings.canDrawOverlays(this)) {
                Toast.makeText(this, "먼저 '다른 앱 위에 표시' 권한을 허용하세요.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                findViewById<Button>(R.id.btnMicPerm).performClick()
                Toast.makeText(this, "마이크 허용 후 다시 시작하세요.", Toast.LENGTH_LONG).show()
                return@setOnClickListener
            }
            fun aliases(raw: String, fallback: String) = java.text.Normalizer.normalize(
                raw.ifBlank { fallback }, java.text.Normalizer.Form.NFKC
            ).split(',', '、', ';', '؛', '،').map { it.lowercase().filter(Char::isLetterOrDigit) }
            val calls = aliases(wake.text.toString(), "시그널")
            val ends = aliases(stop.text.toString(), "그만, 바이바이")
            if (calls.any { it.isBlank() || it in ends } || ends.any { it.isBlank() }) {
                Toast.makeText(this, "서로 다른 시동어와 종료어를 입력하세요.", Toast.LENGTH_LONG).show()
                return@setOnClickListener
            }
            prefs.edit().apply {
                primary.save(this)
                secondary.save(this)
            }.putBoolean("showOrb", showOrb.isChecked).remove("mixed").putString(KEY_URL, url).putString("wake", wake.text.toString().trim())
                .putString("stop", stop.text.toString().trim()).apply()
            ModelStandby.start(this)
            val svc = Intent(this, OverlayService::class.java)
            ContextCompat.startForegroundService(this, svc)
            window.decorView.postDelayed({ if (hasWindowFocus()) moveTaskToBack(true) }, 500)
        }

        findViewById<Button>(R.id.btnExit).setOnClickListener {
            ModelStandby.finish()
            stopService(Intent(this, OverlayService::class.java))
            finishAndRemoveTask()
        }
        findViewById<Button>(R.id.btnStop).setOnClickListener {
            stopService(Intent(this, OverlayService::class.java))
        }
    }

    override fun onStart() {
        super.onStart()
        ModelStandby.observer = { findViewById<android.widget.TextView>(R.id.warmStatus).text = it }
    }

    override fun onStop() {
        ModelStandby.observer = null
        super.onStop()
    }

    override fun onDestroy() {
        if (isFinishing && !OverlayService.running) ModelStandby.finish()
        super.onDestroy()
    }
}
