package expo.modules.stagepedal

import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.view.KeyEvent
import android.view.Window
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class StagePedalModule : Module() {
  private var window: Window? = null
  private var originalCallback: Window.Callback? = null
  private var captureCallback: Window.Callback? = null
  private var mediaSession: MediaSession? = null
  private var capturing = false

  override fun definition() = ModuleDefinition {
    Name("StagePedal")
    Events("onPedal")
    AsyncFunction("start") { startCapture() }.runOnQueue(Queues.MAIN)
    AsyncFunction("stop") { stopCapture() }.runOnQueue(Queues.MAIN)
    OnActivityEntersBackground { stopCapture() }
    OnDestroy { window?.decorView?.post { stopCapture() } }
  }

  private fun keyName(code: Int): String? = when (code) {
    KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight"
    KeyEvent.KEYCODE_DPAD_DOWN -> "ArrowDown"
    KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"
    KeyEvent.KEYCODE_DPAD_UP -> "ArrowUp"
    KeyEvent.KEYCODE_PAGE_DOWN -> "PageDown"
    KeyEvent.KEYCODE_PAGE_UP -> "PageUp"
    KeyEvent.KEYCODE_SPACE -> " "
    KeyEvent.KEYCODE_ENTER -> "Enter"
    KeyEvent.KEYCODE_MEDIA_NEXT -> "MediaNextTrack"
    KeyEvent.KEYCODE_MEDIA_PREVIOUS -> "MediaPreviousTrack"
    else -> null
  }

  private fun emitKey(key: String, repeat: Boolean = false) {
    sendEvent("onPedal", mapOf("key" to key, "repeat" to repeat))
  }

  private fun startCapture() {
    stopCapture()
    val activity = appContext.currentActivity ?: throw IllegalStateException("No foreground activity")
    val currentWindow = activity.window
    val original = currentWindow.callback ?: throw IllegalStateException("No window callback")
    val capture = object : Window.Callback by original {
      override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (!capturing) return original.dispatchKeyEvent(event)
        val key = keyName(event.keyCode) ?: return original.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_DOWN) emitKey(key, event.repeatCount > 0)
        return true
      }
    }
    window = currentWindow
    originalCallback = original
    captureCallback = capture
    capturing = true
    currentWindow.callback = capture

    // No audio or background service: capture media next/previous only while Stage Mode is foreground.
    mediaSession = MediaSession(activity, "CancioneroStagePedal").also { session ->
      session.setCallback(object : MediaSession.Callback() {
        override fun onSkipToNext() { emitKey("MediaNextTrack") }
        override fun onSkipToPrevious() { emitKey("MediaPreviousTrack") }
        override fun onMediaButtonEvent(intent: android.content.Intent): Boolean {
          @Suppress("DEPRECATION")
          val event = intent.getParcelableExtra<KeyEvent>(android.content.Intent.EXTRA_KEY_EVENT)
          val key = event?.let { keyName(it.keyCode) }
          if (event != null && key != null) {
            if (event.action == KeyEvent.ACTION_DOWN) emitKey(key, event.repeatCount > 0)
            return true
          }
          return super.onMediaButtonEvent(intent)
        }
      })
      session.setPlaybackState(PlaybackState.Builder()
        .setActions(PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS)
        .setState(PlaybackState.STATE_PAUSED, 0, 0f).build())
      session.isActive = true
    }
  }

  private fun stopCapture() {
    capturing = false
    if (window?.callback === captureCallback && originalCallback != null) window?.callback = originalCallback
    window = null
    originalCallback = null
    captureCallback = null
    mediaSession?.isActive = false
    mediaSession?.release()
    mediaSession = null
  }
}
