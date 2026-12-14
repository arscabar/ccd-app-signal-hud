package ai.surromind.signalhud

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.util.Base64
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread

class VoiceInput(private val hud: FloatingHud) {
    @Volatile private var running = true
    private val queued = AtomicInteger()

    @SuppressLint("MissingPermission")
    private fun capture(source: Int) {
        val mono = AudioFormat.CHANNEL_IN_MONO
        val format = AudioFormat.ENCODING_PCM_16BIT
        val size = AudioRecord.getMinBufferSize(16000, mono, format)
        val recorder = AudioRecord(source, 16000, mono, format, maxOf(6400, size))
        try {
            recorder.startRecording()
            check(recorder.recordingState == AudioRecord.RECORDSTATE_RECORDING)
            val frame = ByteArray(1600)
            var offset = 0
            while (running) {
                val n = recorder.read(frame, offset, frame.size - offset, AudioRecord.READ_BLOCKING)
                check(n > 0)
                offset += n
                if (offset < frame.size) continue
                offset = 0
                if (queued.get() >= 5) continue
                val encoded = Base64.encodeToString(frame, Base64.NO_WRAP)
                queued.incrementAndGet()
                hud.web.post {
                    queued.decrementAndGet()
                    if (running) hud.send(encoded)
                }
            }
        } finally {
            recorder.release()
        }
    }

    init {
        thread(name = "SignalVoice") {
            var source = MediaRecorder.AudioSource.VOICE_RECOGNITION
            while (running) {
                try {
                    capture(source)
                } catch (_: Exception) {
                    if (!running) break
                    hud.web.post { if (running) hud.send("error") }
                    source = MediaRecorder.AudioSource.MIC
                    Thread.sleep(3000)
                }
            }
        }

    }

    fun close() {
        running = false
    }
}
