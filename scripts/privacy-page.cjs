const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.join(__dirname, '..')
const names = { uz: 'O‘zbek', en: 'English', ru: 'Русский' }
const languages = Object.keys(names)
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const en = require('../src/i18n/en.json')
const mail = 'info@asqarbekdev.uz'
const directory = path.join(root,'docs','privacy-policy')
const app = fs.readFileSync(path.join(root,'src/screens/privacy.tsx'),'utf8')
assert(app.includes(mail))
const articles = languages.map(lang => {
  const messages = require('../src/i18n/'+lang+'.json')
  assert.deepEqual(Object.keys(messages).sort(),Object.keys(en).sort())
  for(const [key,value] of Object.entries(messages)) assert(value.trim(),lang+' '+key)
  const sections = ['voice','field','net','data'].map(key =>
    '<h3>'+escape(messages[key+'Title'])+'</h3><p>'+escape(messages[key+'Body'])+'</p>'
  ).join('\n')
  return '<article lang="'+lang+'" id="'+lang+'"><h2>'+escape(messages.privacy)+'</h2>\n'+sections+
    '<h3>'+escape(messages.contact)+'</h3><a href="mailto:'+mail+'">'+mail+'</a></article>'
})
const nav = languages.map(code=>'<a lang="'+code+'" href="#'+code+'">'+names[code]+'</a>').join(' ')
const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quill for Android · Privacy policy</title>
<style>
body{font:17px/1.6 system-ui,sans-serif;margin:auto;max-width:42rem;padding:0 1.25rem 4rem;color:#201e36}
nav{position:sticky;top:0;background:white;padding:1rem 0;border-bottom:1px solid #ddd}
nav a{margin-right:1rem}a{color:#5035bf}article{scroll-margin-top:5rem;padding:1rem 0 2rem;border-bottom:1px solid #ddd}
h2{line-height:1.2;color:#5035bf;font-size:1.8rem}h3{margin-bottom:0}p{margin-top:.4rem}
</style>
<h1>Quill · Android</h1>
<nav>${nav}</nav>
${articles.join('\n')}
</html>
`
const file=path.join(directory,'index.html')
if(process.argv.includes('--check')){
  assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n'),html,'Run node scripts/privacy-page.cjs')
}else{
  fs.mkdirSync(directory,{recursive:true})
  fs.writeFileSync(file,html)
}
console.log('Checked '+Object.keys(en).length+' translations per language, 3 policies and contact email.')
