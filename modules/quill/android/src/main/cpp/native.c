#include <jni.h>
#include <stdlib.h>
#include <string.h>
#include "tinyasr.h"
#include "tinylid.h"
#define FN(name) Java_uz_quill_Engine_##name
typedef struct {tinyasr_models *model; tinyasr_session *session;} Engine;
JNIEXPORT jlong JNICALL FN(open)(JNIEnv *e,jobject self,jstring file,jstring vad,jstring lang){
 const char *a=(*e)->GetStringUTFChars(e,file,0), *b=(*e)->GetStringUTFChars(e,vad,0), *l=(*e)->GetStringUTFChars(e,lang,0);
 Engine *h=calloc(1,sizeof(Engine));
 char err[256]={0};
 h->model=tinyasr_load_file(a,b,err,sizeof err);
 if(h->model){
   tinyasr_set_threads(h->model,2);
   h->session=tinyasr_session_new(h->model,l,l,0,4,0);
 }
 (*e)->ReleaseStringUTFChars(e,file,a);
 (*e)->ReleaseStringUTFChars(e,vad,b);
 (*e)->ReleaseStringUTFChars(e,lang,l);
 if(!h->session){tinyasr_free(h->model);free(h);return 0;}
 return (jlong)(intptr_t)h;
}
JNIEXPORT jbyteArray JNICALL FN(feed)(JNIEnv *e,jobject self,jlong ptr,jfloatArray audio,jint n){
 Engine *h=(Engine*)(intptr_t)ptr;
 jfloat *p=audio?(*e)->GetFloatArrayElements(e,audio,NULL):NULL;
 const char *s=p?tinyasr_session_push(h->session,p,n):tinyasr_session_finish(h->session);
 if(p)(*e)->ReleaseFloatArrayElements(e,audio,p,JNI_ABORT);
 int len=s?strlen(s):0;
 jbyteArray out=(*e)->NewByteArray(e,len);
 if(len)(*e)->SetByteArrayRegion(e,out,0,len,(const jbyte*)s);
 return out;
}
JNIEXPORT void JNICALL FN(close)(JNIEnv *e,jobject self,jlong ptr){
 Engine *h=(Engine*)(intptr_t)ptr;
 tinyasr_session_free(h->session);tinyasr_free(h->model);free(h);
}
JNIEXPORT jstring JNICALL FN(detect)(JNIEnv *e,jobject self,jbyteArray bytes,jfloatArray audio,jint n,jstring codes){
 jbyte *data=(*e)->GetByteArrayElements(e,bytes,NULL);
 TinylidModel *m=tinylid_load((uint8_t*)data,(*e)->GetArrayLength(e,bytes));
 (*e)->ReleaseByteArrayElements(e,bytes,data,JNI_ABORT);
 if(!m)return NULL;
 jfloat *p=(*e)->GetFloatArrayElements(e,audio,NULL);
 const char *langs=(*e)->GetStringUTFChars(e,codes,NULL);
 int count=tinylid_num_languages(m);
 float *pr=calloc(count,sizeof(float));
 jstring out=NULL;
 if(tinylid_predict(m,p,n,16000,0,pr)>=0 && !tinylid_restrict(m,pr,langs,pr)){
   float best=0;
   for(int i=0;i<count;i++){
     const char *code=tinylid_language(m,i);
     if(pr[i]>best && strcmp(code,"other")){best=pr[i];out=(*e)->NewStringUTF(e,code);}
   }
 }
 free(pr);(*e)->ReleaseFloatArrayElements(e,audio,p,JNI_ABORT);
 (*e)->ReleaseStringUTFChars(e,codes,langs);tinylid_free(m);return out;
}
