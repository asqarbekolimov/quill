// Local production tool. Requires ffmpeg and @napi-rs/canvas 1.2.1.
// Use only a reviewed 720x1560 Samsung recording matching the crop and time map.
// Keep the raw recording outside version control. Never ship it with the app.
const {createCanvas}=require('@napi-rs/canvas')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const src='.tools/quill-raw.mp4'
const out='modules/quill/android/src/main/res/raw'
const titles={
 uz:['O‘rnatilgan ilovalar','Quill’ni tanlang','Xizmatni yoqing','Ruxsatni tekshiring'],
 en:['Installed apps','Select Quill','Turn on the service','Review access'],
 ru:['Установленные приложения','Выберите Quill','Включите службу','Проверьте доступ']
}
const notes={
 uz:['Maxsus imkoniyatlar menyusida shu bo‘limni oching.','Ro‘yxatda Quill — voice typing qatorini bosing.','Yuqoridagi asosiy tugmani bosing.','Ogohlantirishni o‘qing. Faqat rozi bo‘lsangiz, ruxsat bering.','Orqaga qayting va diktovka tilini tanlang.'],
 en:['Open this section in Accessibility settings.','Tap Quill — voice typing in the list.','Use the main switch at the top.','Read the warning. Allow access only if you agree.','Go back and choose your dictation language.'],
 ru:['Откройте этот раздел в специальных возможностях.','Нажмите Quill — voice typing в списке.','Нажмите верхний переключатель.','Прочитайте предупреждение. Разрешите доступ, только если согласны.','Вернитесь и выберите язык диктовки.']
}
function run(args){execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'})}
const sections=[[0.65,590,462,116],[4.65,80,400,96],[8.65,80,105,103],[12.65,770,0,0]]
fs.mkdirSync(out,{recursive:true})
for(const [i,[time,y,top,height]] of sections.entries()){
 const filters=['fps=15','trim=start='+time+':duration=2.8','setpts=PTS-STARTPTS','crop=720:760:0:'+y]
 if(i===1)filters.push('drawbox=x=0:y=96:w=720:h=308:color=black:t=fill','drawbox=x=0:y=492:w=720:h=268:color=black:t=fill')
 if(i<3)filters.push('drawbox=x=17:y='+top+':w=686:h='+height+':color=0xAD95FF:t=6')
 run(['-i',src,'-t','2.8','-an','-vf',filters.join(','),'-c:v','libx264','-crf','14','-pix_fmt','yuv420p','.tools/part'+i+'.mp4'])
}
for(const lang of Object.keys(titles)){
 const clips=[]
 for(let i=0;i<4;i++){
 const canvas=createCanvas(720,1080),c=canvas.getContext('2d')
 c.fillStyle='#15132b';c.fillRect(0,0,720,1080)
 function title(text,y,size,color,max=650){
 c.font='bold '+size+'px "Segoe UI"';c.textAlign='center';c.fillStyle=color;c.fillText(text,360,y,max)
 }
 title('Quill     •     '+(i+1)+' / 4',48,31,'#c6b7ff')
 title(titles[lang][i],113,49,'#ffffff')
 let line='',y=970
 c.font='bold 35px "Segoe UI"'
 for(const word of notes[lang][i].split(' ')){
 if(c.measureText(line+' '+word).width>650){title(line,y,35,'white');line='';y+=44}
 line+=(line?' ':'')+word
 }
 title(line,y,35,'white')
 fs.writeFileSync('.tools/caption.png',canvas.toBuffer('image/png'))
 const file='scene'+i+'.mp4'
 run(['-i','.tools/part'+i+'.mp4','-loop','1','-framerate','15','-i','.tools/caption.png','-filter_complex','[0:v]setpts=2.5*PTS,fps=15,tpad=stop_mode=clone:stop_duration=1[ui];[1:v][ui]overlay=0:140','-t','7','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','veryfast','.tools/'+file])
 clips.push('file '+file)
 }
 fs.writeFileSync('.tools/scenes.txt',clips.join('\n'))
 run(['-f','concat','-safe','1','-i','.tools/scenes.txt','-c','copy','-movflags','+faststart',out+'/guide_'+lang+'.mp4'])
}
