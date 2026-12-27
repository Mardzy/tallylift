package app.tallylift

import android.app.Activity
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.view.WindowManager
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // Set here, not in the manifest: without it the system may pan the window as well as report the keyboard.
    @Suppress("DEPRECATION")
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    keepAboveKeyboard(findViewById(android.R.id.content))
  }

  // Edge to edge, the keyboard only shrinks what the WebView shows, so the page scrolls up and pushes its top (the AI
  // coach's header) under the status bar (#871). Padding the content by the keyboard's height resizes the page instead.
  private fun keepAboveKeyboard(content: View) {
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val keyboard = WindowInsetsCompat.Type.ime()
      val height = insets.getInsets(keyboard).bottom
      view.setPadding(0, 0, 0, height)
      val rest = WindowInsetsCompat.Builder(insets).setInsets(keyboard, Insets.NONE)
      if (height > 0) {
        // The keyboard covers the navigation bar, so the page must not leave room for it as well.
        val bars = WindowInsetsCompat.Type.systemBars()
        val old = insets.getInsets(bars)
        rest.setInsets(bars, Insets.of(old.left, old.top, old.right, 0))
      }
      rest.build()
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
      // Same as the page's background (DARK_PAGE_BACKGROUND in src/theme.ts, or white; a test checks the dark one), so no strip shows behind the bars.
      window.setBackgroundDrawable(ColorDrawable(if (dark) DARK_BACKGROUND else LIGHT_BACKGROUND))
    }
  }

  private companion object {
    val DARK_BACKGROUND = Color.parseColor("#0B0F17")
    val LIGHT_BACKGROUND = Color.WHITE
  }
}
