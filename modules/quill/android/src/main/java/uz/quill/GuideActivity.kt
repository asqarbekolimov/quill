package uz.quill

import android.app.Activity
import android.app.PictureInPictureParams
import android.content.Intent
import android.provider.Settings
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.util.Rational
import android.view.View
import android.widget.Toast
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import java.lang.ref.WeakReference
import android.view.Gravity
import android.view.WindowInsets
import android.widget.Button
import android.widget.FrameLayout
import android.widget.MediaController
import android.widget.VideoView

class GuideActivity : Activity() {
    companion object {
        // Only return from an explicit setup attempt, never a later service restart.
        private var returnUntil = 0L
        private var guide: WeakReference<GuideActivity>? = null

        fun onAccessConnected(service: Dictation) {
            if (SystemClock.elapsedRealtime() >= returnUntil) return
            returnUntil = 0L
            guide?.get()?.finish()
            guide = null
            val launch = service.packageManager.getLaunchIntentForPackage(service.packageName) ?: return
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            service.startActivity(launch)
        }
    }

    private lateinit var video: VideoView
    private var position = 0
    private var playing = true

    private lateinit var controls: MediaController
    private lateinit var close: Button
    private lateinit var pip: Button
    private val supported by lazy { packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE) }
    private val bar get() = (52 * resources.displayMetrics.density).toInt()

    private fun params() = PictureInPictureParams.Builder()
        .setAspectRatio(Rational(2, 3))
        .setAutoEnterEnabled(playing)
        .build()

    private fun playback(active: Boolean) {
        playing = active
        if (supported && !isFinishing) setPictureInPictureParams(params())
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val lang = intent.getStringExtra("locale")
        val resource = when (lang) {
            "en" -> R.raw.guide_en
            "ru" -> R.raw.guide_ru
            else -> R.raw.guide_uz
        }
        position = state?.getInt("position") ?: 0
        playing = state?.getBoolean("playing") ?: true
        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.rgb(20,19,41))
            setOnApplyWindowInsetsListener { view, insets ->
                val safe = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                if (isInPictureInPictureMode) view.setPadding(0,0,0,0)
                else view.setPadding(safe.left,safe.top,safe.right,safe.bottom)
                insets
            }
        }
        video = object : VideoView(this@GuideActivity) {
            override fun start() {
                super.start()
                playback(true)
            }

            override fun pause() {
                super.pause()
                playback(false)
            }
        }
        root.addView(video,FrameLayout.LayoutParams(-1,-1,Gravity.CENTER).apply { topMargin=bar })
        close = Button(this).apply {
            text = when(lang) { "ru" -> "Закрыть"; "en" -> "Close"; else -> "Yopish" }
            isAllCaps = false
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { finish() }
        }
        root.addView(close,FrameLayout.LayoutParams(-2,bar,Gravity.TOP or Gravity.END))
        pip = Button(this).apply {
            text = when (lang) {
                "ru" -> "В мини-окно"
                "en" -> "Picture in picture"
                else -> "Kichik oyna"
            }
            isAllCaps = false
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener {
                controls.hide()
                video.start()
                if (!runCatching { enterPictureInPictureMode(params()) }.getOrDefault(false)) {
                    val message = when (lang) {
                        "en" -> "Picture in picture is unavailable"
                        "ru" -> "Режим мини-окна недоступен"
                        else -> "Kichik oynani ochib bo‘lmadi"
                    }
                    Toast.makeText(context, message, Toast.LENGTH_LONG).show()
                }
            }
        }
        root.addView(pip, FrameLayout.LayoutParams(-2, bar, Gravity.TOP or Gravity.START))
        setContentView(root)
        controls = MediaController(this)
        updateLayout(isInPictureInPictureMode)
        video.setOnCompletionListener {
            playback(false)
            position = 0
            if (isInPictureInPictureMode) finish() else controls.show(0)
        }
        video.setOnPreparedListener {
            if (position > 0) video.seekTo(position)
            if (playing) video.start()
        }
        video.setVideoURI(Uri.parse("android.resource://$packageName/$resource"))
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus || !intent.getBooleanExtra("openSettings", false)) return
        intent.removeExtra("openSettings")
        val pinned = supported && runCatching {
            enterPictureInPictureMode(params())
        }.getOrDefault(false)
        guide = WeakReference(this)
        returnUntil = SystemClock.elapsedRealtime() + 120_000L
        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        if (!pinned) finish()
    }

    private fun updateLayout(small: Boolean) {
        controls.hide()
        video.setMediaController(if (small) null else controls)
        close.visibility = if (small) View.GONE else View.VISIBLE
        pip.visibility = if (small || !supported) View.GONE else View.VISIBLE
        video.layoutParams = (video.layoutParams as FrameLayout.LayoutParams).apply {
            topMargin = if (small) 0 else bar
        }
        window.decorView.requestApplyInsets()
    }

    override fun onPictureInPictureModeChanged(small: Boolean, config: Configuration) {
        super.onPictureInPictureModeChanged(small, config)
        updateLayout(small)
    }

    override fun onStart() {
        super.onStart()
        if (playing) video.start()
    }

    override fun onStop() {
        val resume = playing
        position = video.currentPosition
        video.pause()
        playing = resume
        super.onStop()
    }

    override fun onSaveInstanceState(out: Bundle) {
        out.putInt("position",video.currentPosition.takeIf { it > 0 } ?: position)
        out.putBoolean("playing",playing)
        super.onSaveInstanceState(out)
    }

    override fun onDestroy() {
        video.stopPlayback()
        super.onDestroy()
    }
}
