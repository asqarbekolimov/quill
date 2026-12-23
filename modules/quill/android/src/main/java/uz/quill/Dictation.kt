package uz.quill

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.InputMethod
import android.content.*
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.media.*
import android.os.*
import android.text.InputType
import android.view.*
import android.view.accessibility.AccessibilityEvent
import android.view.inputmethod.EditorInfo
import android.widget.*
import android.animation.ValueAnimator
import android.view.animation.OvershootInterpolator
import android.graphics.drawable.RippleDrawable
import java.util.concurrent.Executors

class Dictation:AccessibilityService(){
    override fun onServiceConnected() {
        super.onServiceConnected()
        GuideActivity.onAccessConnected(this)
    }

    private val ui=Handler(Looper.getMainLooper())
    private val worker=Executors.newSingleThreadExecutor()
    private val wm by lazy {getSystemService(WindowManager::class.java)}
    private val models by lazy {Models(this)}
    private var bubble:LinearLayout?=null
    private lateinit var label:TextView
    private lateinit var mic:ImageButton
    private var editor:InputMethod?=null
    private var owner=""
    @Volatile private var epoch=0
    @Volatile private var listening=false
    private var finishing=false
    private var placed=""
    private var draft=""
    private var fallback=false
    private var uncertain=false
    private var cursor=-1
    private var copyText=""
    private fun message(id:Int):String {
        val lang=models.prefs.getString("uiLocale",null) ?: return getString(id)
        val config=android.content.res.Configuration(resources.configuration)
        config.setLocale(java.util.Locale.forLanguageTag(lang))
        return createConfigurationContext(config).getString(id)
    }
    private fun setupComplete()=acceptedPolicy() && models.prefs.getInt("setupStep",2)==5
    private fun dp(v:Int)=(resources.displayMetrics.density*v).toInt()
    override fun onCreateInputMethod():InputMethod=object:InputMethod(this){
        override fun onStartInput(info:EditorInfo,restarting:Boolean){

            cancel()
            if(!setupComplete())return
            val kind=info.inputType and InputType.TYPE_MASK_CLASS
            val variant=info.inputType and InputType.TYPE_MASK_VARIATION
            if(kind!=InputType.TYPE_CLASS_TEXT || variant in listOf(128,144,224) || info.packageName==null){

                return
            }
            owner=info.packageName
            editor=this
            display()
        }
        override fun onFinishInput(){cancel()}
    }
    override fun onAccessibilityEvent(event:AccessibilityEvent){
        if(!setupComplete())return
        val next=event.packageName?.toString()?:return
        when(event.eventType){
            AccessibilityEvent.TYPE_VIEW_FOCUSED->{
                if(next==owner && event.isPassword)cancel()
            }
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED->{
                // IMEs and other overlays also report full-screen window changes.
                // The input session handles editor changes even for custom activities.
                if(owner.isNotBlank() && next!=owner && event.isFullScreen &&
                    event.className?.toString()?.endsWith("Activity")==true)cancel()
            }
        }
    }
    override fun onInterrupt(){cancel()}
    override fun onDestroy(){cancel();worker.shutdown();super.onDestroy()}
    private fun cancel(){

        editor=null
        owner=""
        hideBubble()
    }
    private fun hideBubble(){
        epoch++
        listening=false
        finishing=false
        bubble?.let{
            mic.animate().cancel()
            mic.clearAnimation()
            runCatching{wm.removeView(it)}
        }
        bubble=null
        placed="";draft="";copyText=""
    }
    private fun display(){
        val row=LinearLayout(this).apply{
            gravity=Gravity.CENTER_VERTICAL
            setPadding(dp(7),dp(8),dp(7),dp(10))
            clipToPadding=false
        }
        label=TextView(this).apply{
            maxWidth=dp(212);maxLines=4;setTextColor(Color.WHITE);textSize=15f
            setPadding(dp(12),dp(10),dp(12),dp(10))
            background=GradientDrawable().apply{cornerRadius=dp(18).toFloat();setColor(0xff1c2034.toInt());setStroke(dp(1),0xff555c7d.toInt())}
            visibility=View.GONE
            setOnClickListener{
                if(copyText.isNotEmpty()){
                    val clip=ClipData.newPlainText("Quill",copyText)
                    clip.description.extras=PersistableBundle().apply{putBoolean(ClipDescription.EXTRA_IS_SENSITIVE,true)}
                    getSystemService(ClipboardManager::class.java).setPrimaryClip(clip)
                    copyText=""; visibility=View.GONE
                }
            }
        }
        mic=ImageButton(this).apply{
            elevation=dp(5).toFloat()
            setPadding(0,0,0,0)
            setColorFilter(Color.WHITE)
            setOnClickListener{
                if(!finishing){
                    if(listening){finishing=true;listening=false;paintButton()}
                    else start()
                }
            }
        }
        row.addView(label,LinearLayout.LayoutParams(-2,-2).apply{marginEnd=dp(8)})
        row.addView(mic,dp(56),dp(56))
        paintButton()
        val lp=WindowManager.LayoutParams(-2,-2,WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,PixelFormat.TRANSLUCENT)
        lp.title="QuillMic"
        lp.gravity=Gravity.END or Gravity.CENTER_VERTICAL
        lp.softInputMode=WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE

        // Keep receiving IME insets on reopen even if Android reuses the same editor.
        val idleFlags=lp.flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        val activeFlags=lp.flags
        lp.flags=idleFlags
        row.alpha=0f
        row.importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        row.setOnApplyWindowInsetsListener { _, insets ->
            val shown=insets.isVisible(WindowInsets.Type.ime())
            row.post {
                if(bubble===row && row.isAttachedToWindow &&
                    row.rootWindowInsets?.isVisible(WindowInsets.Type.ime())==shown &&
                    shown != (lp.flags==activeFlags)){
                    lp.flags=if(shown)activeFlags else idleFlags
                    wm.updateViewLayout(row,lp)
                    row.alpha=if(shown)1f else 0f
                    row.importantForAccessibility=if(shown)View.IMPORTANT_FOR_ACCESSIBILITY_AUTO else View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
                    if(shown)animateMic() else {
                        epoch++
                        listening=false
                        finishing=false
                        placed="";draft="";copyText=""
                        label.visibility=View.GONE
                        mic.animate().cancel()
                        paintButton()
                    }
                }
            }
            insets
        }
        lp.x=dp(6);lp.y=0
        mic.setOnTouchListener(object:View.OnTouchListener{
            var down=0f;var initial=0;var moving=false
            override fun onTouch(v:View,e:MotionEvent):Boolean{
                when(e.actionMasked){
                    MotionEvent.ACTION_DOWN->{down=e.rawY;initial=lp.y;moving=false}
                    MotionEvent.ACTION_MOVE->if(kotlin.math.abs(e.rawY-down)>dp(8)){
                        moving=true
                        lp.y=initial+(e.rawY-down).toInt()
                        if(row.isAttachedToWindow)wm.updateViewLayout(row,lp)
                    }
                    MotionEvent.ACTION_UP->if(!moving)v.performClick()
                }
                return true
            }
        })

        if(runCatching{wm.addView(row,lp)}.isSuccess)bubble=row
    }
    private fun animateMic(){
        mic.alpha=1f
        mic.translationY=0f
        mic.scaleX=1f
        mic.scaleY=1f
        if(ValueAnimator.areAnimatorsEnabled()){
            mic.alpha=0f
            mic.translationY=dp(10).toFloat()
            mic.scaleX=.68f
            mic.scaleY=.68f
            mic.animate().alpha(1f).scaleX(1f).scaleY(1f).translationY(0f)
                .setInterpolator(OvershootInterpolator(1.2f)).setDuration(260).start()
        }
    }
    private fun paintButton(){
        mic.contentDescription=when{finishing->message(R.string.quill_finish);listening->message(R.string.quill_stop);else->message(R.string.quill_start)}
        mic.setImageResource(when{finishing->android.R.drawable.ic_popup_sync; listening->R.drawable.quill_stop;else->R.drawable.quill_mic})
        val surface=GradientDrawable(GradientDrawable.Orientation.TL_BR,when{
            listening->intArrayOf(0xfff36072.toInt(),0xffba1f44.toInt())
            finishing->intArrayOf(0xff585f79.toInt(),0xff333855.toInt())
            else->intArrayOf(0xff8371ff.toInt(),0xff4231c9.toInt())
        }).apply{
            shape=GradientDrawable.OVAL
            setStroke(dp(1),0x88ffffff.toInt())
        }
        mic.background=RippleDrawable(android.content.res.ColorStateList.valueOf(0x44ffffff),surface,null)
        mic.clearAnimation()
        if(listening && ValueAnimator.areAnimatorsEnabled()){
            mic.startAnimation(android.view.animation.ScaleAnimation(1f,1.07f,1f,1.07f,1,.5f,1,.5f).apply{
                duration=720L
                repeatMode=android.view.animation.Animation.REVERSE
                repeatCount=android.view.animation.Animation.INFINITE
            })
        }
    }
    private fun toast(message:String)=Toast.makeText(this,message,Toast.LENGTH_SHORT).show()
    private fun start(){
        if(!setupComplete()){cancel();return}
        if(models.installed().isEmpty()){toast(message(R.string.quill_pack));return}
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=0){toast(message(R.string.quill_permit));return}
        val token=++epoch
        draft="";placed="";copyText="";cursor=-1
        fallback=false;uncertain=false;listening=true;label.visibility=View.GONE;paintButton()
        worker.execute{
            val engine=Speech(models){s->ui.post{if(token==epoch) update(s,false)}}
            var failure:String?=null
            try {
                if(epoch!=token)return@execute
                val rec=AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,16000,AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT,128000)
                try{
                    rec.startRecording()
                    check(rec.recordingState==AudioRecord.RECORDSTATE_RECORDING)
                    val raw=ShortArray(1600)
                    val samples=FloatArray(raw.size)
                    while(listening && epoch==token){
                        val n=rec.read(raw,0,raw.size)
                        check(n>0)
                        for(i in 0 until n)samples[i]=raw[i]/32768f
                        if(epoch==token)engine.push(samples,n)
                    }
                }finally{rec.release()}
                if(token==epoch)engine.finish()
            }catch(e:Throwable){failure=message(R.string.quill_failure)}
            finally{
                engine.release()
                ui.post{
                    if(token==epoch){
                        listening=false;finishing=false;paintButton()
                        if(failure!=null)toast(failure!!) else if(draft.isBlank())toast(message(R.string.quill_silent))
                        if(draft.isNotBlank())update(draft,true)
                        draft="";placed=""
                    }
                }
            }
        }
    }
    private fun update(text:String,final:Boolean){
        draft=text
        val conn=editor?.currentInputConnection
        if(conn==null)fallback=true
        if(final && !fallback && placed.isNotEmpty() && placed==text){
            val verified=conn?.getSurroundingText(placed.length,0,0)
            if(verified==null || !verified.text.take(verified.selectionStart).endsWith(placed)){
                fallback=true
                uncertain=true
            }
        }
        if(conn!=null && !fallback && text!=placed){
            val around=runCatching{conn.getSurroundingText(placed.length+8,1,0)}.getOrNull()
            val pos=around?.let{it.offset+it.selectionEnd}?:-1
            if(around==null || around.offset<0 || around.selectionStart!=around.selectionEnd ||
                (cursor>=0 && cursor!=pos) || !around.text.take(around.selectionStart).endsWith(placed)){
                fallback=true
                uncertain=placed.isNotEmpty() || (around!=null && around.selectionStart!=around.selectionEnd)
            }else{
                val append=text.startsWith(placed)
                if(!append){
                    conn.setSelection(pos-placed.length,pos)
                    val check=conn.getSurroundingText(0,0,0)
                    if(check==null || check.text.toString()!=placed || check.offset+check.selectionEnd!=pos || check.selectionEnd-check.selectionStart!=placed.length){
                        if(check!=null && check.offset+check.selectionEnd==pos && check.text.toString()==placed)
                            conn.setSelection(pos,pos)
                        fallback=true;uncertain=true
                    }
                }
                if(!fallback){
                    conn.commitText(if(append)text.substring(placed.length) else text,1,null)
                    cursor=pos-placed.length+text.length
                    placed=text
                }
            }
        }
        if(!fallback)return
        label.visibility=View.VISIBLE
        label.text=text
        if(final){
            if(!uncertain && placed.isEmpty() && conn!=null && editor?.currentInputStarted==true){
                conn.commitText(text,1,null)
                val after=conn.getSurroundingText(text.length,0,0)
                if(after!=null && after.text.take(after.selectionStart).endsWith(text)){
                    label.visibility=View.GONE
                    return
                }
            }
            copyText=text
            label.text=message(R.string.quill_copy)+"  ·  "+text.take(95)
        }
    }
}
