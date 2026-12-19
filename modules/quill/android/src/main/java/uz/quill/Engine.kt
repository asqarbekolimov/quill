package uz.quill

import org.json.*

internal object Engine {
    init { System.loadLibrary("quill") }
    external fun open(file:String,vad:String,lang:String):Long
    external fun feed(ptr:Long,audio:FloatArray?,n:Int):ByteArray
    external fun close(ptr:Long)
    external fun detect(model:ByteArray,audio:FloatArray,n:Int,codes:String):String?
}

internal class Speech(val models:Models,val show:(String)->Unit){
    private val langs=models.installed()
    private val selected=models.prefs.getString("lang","auto")
    private var handle=0L
    private var committed=""
    private var partial=""
    private var last=""
    private var compact=false
    private val lead=FloatArray(22400)
    private var size=0
    private var voiced=0
    private fun base(code:String)=if(code.startsWith("ku-"))code else code.substringBefore('-').substringBefore('_')
    private fun start(){
        check(langs.isNotEmpty()){"Avval Quill’da til yuklang"}
        val choices=langs.keys.distinctBy(::base)
        val lang=if(selected!=null && selected in langs) selected else if(choices.size==1) choices.first() else {
            val detected=Engine.detect(models.file(models.lid).readBytes(),lead,size,choices.joinToString(","){base(it)})
            choices.firstOrNull{base(it)==detected}?:choices.first()
        }
        compact=base(lang) in listOf("zh","ja","yue","th","lo","my","km")
        handle=Engine.open(models.file(langs.getValue(lang)).path,models.file(models.vad).path,lang)
        check(handle!=0L){"Model ochilmadi"}
        if(size>0) decode(lead,size)
    }
    fun push(data:FloatArray,n:Int){
        if(handle!=0L) return decode(data,n)
        if(selected in langs.keys || langs.keys.distinctBy(::base).size==1){
            start()
            return decode(data,n)
        }
        if(voiced==0 && (0 until n).none{kotlin.math.abs(data[it])>0.009f}) return
        voiced+=n
        val used=minOf(n,lead.size-size)
        data.copyInto(lead,size,0,used)
        size+=used
        if(size==lead.size){
            start()
            if(n>used) decode(data.copyOfRange(used,n),n-used)
        }
    }
    fun finish(){
        if(handle==0L && size>0) start()
        if(handle!=0L) decode(null,0)
    }
    fun release(){if(handle!=0L) Engine.close(handle)}
    private fun join(parts:List<String>)=parts.filter{it.isNotBlank()}.joinToString(if(compact) "" else " ")
    private fun words(a:JSONArray)=buildString{
        for(i in 0 until a.length()){
            val word=a.getJSONObject(i)
            if(isNotEmpty() && !word.optBoolean("join",compact)) append(' ')
            append(word.getString("text").trim())
        }
    }
    private fun decode(data:FloatArray?,n:Int){
        val raw=Engine.feed(handle,data,n)
        if(raw.isEmpty()) return
        val events=JSONArray(String(raw,Charsets.UTF_8))
        for(i in 0 until events.length()){
            val event=events.getJSONObject(i)
            when(event.getString("type")){
                "commit"->{committed=join(listOf(committed,words(event.getJSONArray("words"))));partial=""}
                "partial"->partial=join(listOf(words(event.getJSONArray("open")),words(event.getJSONArray("tail"))))
                "replace"->{committed=words(event.getJSONArray("words"));partial=""}
            }
        }
        val result=join(listOf(committed,partial))
        if(result!=last && result.isNotBlank()){last=result;show(result)}
    }
}
