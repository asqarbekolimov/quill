package uz.quill

import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.*
import java.io.File
import java.net.URL
import java.security.MessageDigest
import java.util.zip.GZIPInputStream

internal const val POLICY_VERSION=1
internal fun Context.acceptedPolicy() = getSharedPreferences("quill",0).getInt("policy",0)==POLICY_VERSION

class Models(val ctx:Context) {
    val dir=File(ctx.noBackupFilesDir,"speech").apply { mkdirs() }
    val prefs=ctx.getSharedPreferences("quill",0)
    val catalog=JSONObject(ctx.assets.open("catalog.json").bufferedReader().use{it.readText()})
    val packs=catalog.getJSONArray("packs")
    val vad="silero_vad.onnx"
    val lid="tinylid.bin"
    fun file(id:String)=File(dir,id)
    fun installed()=buildMap<String,String>{
        for(i in 0 until packs.length()){
            val pack=packs.getJSONObject(i)
            val id=pack.getString("id")
            if(file(id).exists()){
                val langs=pack.getJSONArray("langs")
                for(j in 0 until langs.length()) putIfAbsent(langs.getString(j),id)
            }
        }
    }
    fun pack(id:String):JSONObject=(0 until packs.length()).map{packs.getJSONObject(it)}.first{it.getString("id")==id}
    companion object { @Volatile var progress=0 }
    fun download(id:String){
        if(file(id).exists()) return
        val hash=catalog.getJSONObject("hashes").getString(id)
        val url="https://raw.githubusercontent.com/dkaraush/tinyasr/f8b2a9bf607c81cd55e8e72ab906c7a5ad2090f7/models/$id.gz"
        val zip=file("$id.tmp")
        val raw=file("$id.part")
        try {
            val conn=URL(url).openConnection().apply{connectTimeout=20000;readTimeout=40000}
            conn.getInputStream().use{src->zip.outputStream().use{out->
                val buf=ByteArray(65536)
                var total=0
                while(true){
                    val n=src.read(buf)
                    if(n<0) break
                    total+=n
                    check(total<80_000_000)
                    out.write(buf,0,n)
                    if(conn.contentLength>0) progress=(total*100L/conn.contentLength).toInt()
                }
            }}
            val digest=MessageDigest.getInstance("SHA-1")
            digest.update(("blob "+zip.length()+"\u0000").toByteArray())
            zip.inputStream().use{src-> val buf=ByteArray(65536); while(true){val n=src.read(buf); if(n<0) break; digest.update(buf,0,n)}}
            check(digest.digest().joinToString(""){"%02x".format(it)}==hash){"Model fayli to‘liq emas"}
            GZIPInputStream(zip.inputStream().buffered()).use{src->raw.outputStream().use{src.copyTo(it)}}
            check(raw.renameTo(file(id)))
        } finally { zip.delete(); raw.delete() }
    }
}

class QuillModule:Module(){
    private val context get()=requireNotNull(appContext.reactContext)
    private val models by lazy { Models(context) }
    override fun definition()=ModuleDefinition{
        Name("Quill")
        Function("preferences"){
            val system=context.resources.configuration.locales[0].language
            val savedStep = models.prefs.getInt("setupStep", 2).coerceIn(2, 5)
            val step = when {
                context.acceptedPolicy() -> savedStep
                models.prefs.contains("policy") -> 1
                else -> 0
            }
            mapOf("locale" to models.prefs.getString("uiLocale",if(system in listOf("ru","en"))system else "uz"),
                "step" to step,
                "accepted" to context.acceptedPolicy(),"version" to POLICY_VERSION)
        }
        Function("setLocale"){lang:String->
            require(lang in listOf("uz","ru","en"))
            models.prefs.edit().putString("uiLocale",lang).apply()
        }
        Function("acceptPolicy"){version:Int->
            version==POLICY_VERSION && models.prefs.edit().putInt("policy",version).commit()
        }
        Function("saveSetupStep"){step:Int->
            require(context.acceptedPolicy() && step in 2..5)
            // Completion is permanent, including after a policy update.
            if (models.prefs.getInt("setupStep", 2) == 5) {
                true
            } else {
                models.prefs.edit().putInt("setupStep", step).commit()
            }
        }
        Function("languageNames"){lang:String,codes:List<String>->
            val locale=java.util.Locale.forLanguageTag(lang)
            val variants=mapOf("sr_latn" to "sr-Latn","no-Bokmål" to "nb","no-Nynorsk" to "nn")
            codes.associateWith { code ->
                val tag=variants[code]?:code
                val name=java.util.Locale.forLanguageTag(tag).getDisplayName(locale)
                val suffix=tag.substringAfter('-', "")
                val display=if(suffix.length>4) java.util.Locale.forLanguageTag(tag.substringBefore('-')).getDisplayName(locale)+" ("+suffix+")" else name
                display.replaceFirstChar { it.titlecase(locale) }
            }
        }
        Function("status"){
            val active=Settings.Secure.getString(context.contentResolver,Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
            mapOf("active" to active.contains(context.packageName+"/uz.quill.Dictation"),
                "selected" to models.prefs.getString("lang","auto"),
                "installed" to models.installed().keys.toList(),
                "files" to models.dir.list().orEmpty().toList())
        }
        Function("openGuidedSettings"){locale:String->
            val activity=requireNotNull(appContext.currentActivity)
            activity.startActivity(Intent(activity, GuideActivity::class.java)
                .putExtra("locale", locale)
                .putExtra("openSettings", true))
        }
        Function("settings"){
            context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        Function("select"){code:String->
            require(code=="auto" || code in models.installed())
            models.prefs.edit().putString("lang",code).apply()
        }
        Function("progress"){Models.progress}
        AsyncFunction("install"){id:String->
            models.pack(id)
            synchronized(models){
                for(name in listOf(models.vad,models.lid,id)){
                    Models.progress=0
                    models.download(name)
                }
            }
            true
        }
        AsyncFunction("remove"){id:String->
            models.pack(id)
            synchronized(models){
                check(models.file(id).delete())
                if(models.prefs.getString("lang","auto") !in models.installed().keys)
                    models.prefs.edit().putString("lang","auto").apply()
            }
            true
        }
    }
}
