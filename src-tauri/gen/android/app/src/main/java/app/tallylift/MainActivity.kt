package app.tallylift

import android.app.Activity
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    keepAboveKeyboard(findViewById(android.R.id.content))
  }

  // Edge to edge, the keyboard only shrinks what the WebView shows, so the page scrolls up and pushes its top (the AI
  // coach's header) under the status bar (#871). Padding the content by the keyboard's height resizes the page instead.
  private fun keepAboveKeyboard(content: View) {
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val keyboard = WindowInsetsCompat.Type.ime()
      view.setPadding(0, 0, 0, insets.getInsets(keyboard).bottom)
      WindowInsetsCompat.Builder(insets).setInsets(keyboard, Insets.NONE).build()
    }
  }

  // The page calls window.TallyLiftSystemBars.setDark(dark) whenever the app's theme changes (src/app/systemBars.ts).
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(SystemBars(this), "TallyLiftSystemBars")
  }
}

/**
 * enableEdgeToEdge() reads the phone's night mode once, so it misses the app's own theme setting and any change
 * while the app is open. This follows the app's theme: bar icon colour and the window background behind the bars.
 */
class SystemBars(private val activity: Activity) {
  @JavascriptInterface
  fun setDark(dark: Boolean) {
    activity.runOnUiThread {
      val window = activity.window
      val controls = WindowCompat.getInsetsController(window, window.decorView)
      controls.isAppearanceLightStatusBars = !dark
      controls.isAppearanceLightNavigationBars = !dark
      // Same as the page's background (public/theme-init.js, Fluent white), so no strip shows behind the bars.
      window.setBackgroundDrawable(ColorDrawable(if (dark) DARK_BACKGROUND else LIGHT_BACKGROUND))
    }
  }

  private companion object {
    val DARK_BACKGROUND = Color.parseColor("#1F1F1F")
    val LIGHT_BACKGROUND = Color.WHITE
  }
}
