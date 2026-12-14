package ai.surromind.signalhud

import android.annotation.SuppressLint
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.webkit.WebView

@SuppressLint("ClickableViewAccessibility")
fun WebView.installGestures(hud: FloatingHud) {
    var x = 0f
    var y = 0f
    var moving = false
    val slop = maxOf(ViewConfiguration.get(context).scaledTouchSlop, (14 * resources.displayMetrics.density).toInt())
    setOnTouchListener { _, e ->
        if (e.action == MotionEvent.ACTION_OUTSIDE) {
            if (hud.expanded) hud.toggle(false)
            return@setOnTouchListener true
        }
        if (hud.expanded) return@setOnTouchListener false
        when (e.action) {
            MotionEvent.ACTION_DOWN -> {
                x = e.rawX
                y = e.rawY
                moving = false
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = (e.rawX - x).toInt()
                val dy = (e.rawY - y).toInt()
                if (moving || dx * dx + dy * dy > slop * slop) {
                    moving = true
                    hud.update(false, dx, dy)
                    x = e.rawX
                    y = e.rawY
                }
            }
            MotionEvent.ACTION_UP -> if (!moving) hud.toggle(true)
        }
        true
    }
}
