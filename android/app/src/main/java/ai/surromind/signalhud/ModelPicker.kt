package ai.surromind.signalhud

import android.app.AlertDialog
import android.content.SharedPreferences
import android.widget.*
import androidx.core.widget.doAfterTextChanged
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

class ModelPicker(
    private val host: MainActivity, input: EditText, buttonId: Int,
    private val key: String, title: String, fallback: String
) {
    private val prefs = host.getSharedPreferences(MainActivity.PREFS, 0)
    private var id = prefs.getString(key, "").orEmpty()
    private var name = prefs.getString(key+"Name", fallback).orEmpty()

    init {
        val button = host.findViewById<Button>(buttonId)
        fun select(item: String, label: String) {
            id = item
            name = label
            button.text = "$title · $name"
        }
        select(id, if (id.isEmpty()) fallback else name)
        input.doAfterTextChanged { select("", fallback) }
        button.setOnClickListener {
            val url = input.text.toString().trim()
            button.isEnabled = false
            thread {
                val choices = linkedMapOf("" to fallback)
                runCatching {
                    val connection = URL(URL(url), "models").openConnection() as HttpsURLConnection
                    try {
                        connection.instanceFollowRedirects = false
                        connection.connectTimeout = 4500
                        connection.readTimeout = 4500
                        connection.setRequestProperty("x-signal","1")
                        val data = connection.inputStream.bufferedReader().use { it.readText() }
                        val models = JSONObject(data).getJSONArray("models")
                        for (i in 0 until models.length()) {
                            val m = models.getJSONObject(i)
                            val code = m.getString("id")
                            if (m.optBoolean("ready") && code != "meter")
                                choices[code] = m.optString("name",code)
                        }
                    } finally { connection.disconnect() }
                }
                host.runOnUiThread {
                    button.isEnabled = true
                    if (host.isDestroyed || host.isFinishing || url != input.text.toString().trim()) return@runOnUiThread
                    AlertDialog.Builder(host).setTitle(if (choices.size>1) title else "허브 주소와 인식기를 확인하세요")
                        .setItems(choices.values.toTypedArray()) { _, i ->
                            select(choices.keys.elementAt(i), choices.values.elementAt(i))
                        }.show()
                }
            }
        }
    }

    fun save(editor: SharedPreferences.Editor) {
        editor.putString(key,id).putString(key+"Name",name)
    }
}
