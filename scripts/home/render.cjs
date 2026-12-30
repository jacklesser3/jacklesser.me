const fs=require('fs'),root=process.cwd()+'/src/components/portfolio/',read=f=>fs.readFileSync(f,'utf8'),old=read(__dirname+'/hero.html'),data=f=>JSON.parse(read(root+f+'.json')),vid=data('videos'),details=data('photoDetails'),pics=data('photos'),photos=Object.values(pics).flat().filter((v,i,a)=>a.findIndex(x=>x.src===v.src)===i)
// Reuse the rendered links and SVGs from the shared socialLinks component.
const socialRow = read('out/connect/index.html').match(/<nav[^>]*data-social-row="true"[^>]*>([\s\S]*?)<\/nav>/)
if (!socialRow) throw new Error("Missing contact page social links")
const workOrder=[0,2,1], workNames=['Imagine IF','Bitcoin Park','Tangents']
const chapters=require('./chapters.json')
const workImages=['/portfolio/photos/if26-hash-hashemian.webp',chapters[1].poster,chapters[2].poster]
const asset=f=>'data:'+({woff2:'font/woff2',jpg:'image/jpeg',webp:'image/webp'}[f.split('.').pop()])+';base64,'+fs.readFileSync(f).toString('base64')
vid.Tangents.sort((a,b)=>Number(b.id==='Ev57R9u_tps')-Number(a.id==='Ev57R9u_tps'))
const hero=old.replace('SKILLS_OVERVIEW',read(__dirname+'/skills.html')).replace('BARLOW_FONT',asset('src/app/fonts/barlow-condensed-500.woff2'))
 .replace('DM_FONT',asset('src/app/fonts/dm-sans.woff2'))
let s=hero.replace('<main>','<div class="landing"><main>')+read(__dirname+'/extra.html')+`<style>
body{background:#11243a;color:#f6f3ed}a,button{color:inherit;text-decoration:none}button{background:none;border:0;padding:0;font:inherit;cursor:pointer}a:hover,button:hover{color:#edc07c}
main:after{content:"";position:absolute;inset:72% 0 0;background:linear-gradient(transparent,#11243a);pointer-events:none}aside{z-index:2}
section{margin:0 7%;padding:4vw 0;gap:5vw}h2{font-size:5.4vw;letter-spacing:-.02em}h3{font:3.65vw/1.1 B}p{line-height:1.5}section p{font-size:clamp(17px,1.38vw,22px);color:#d0d9e2;margin:16px 0 22px;max-width:36em}
section a,footer a{color:#efca91}small{line-height:1.65}
.intro{padding:4vw 0 5vw;align-items:flex-start}.intro article{padding:0;width:43%}.intro h2{margin-top:20px}.intro summary{width:52%}
.intro h3{font-size:2.7vw;display:flex;align-items:center;gap:20px}.intro p{margin-bottom:30px}.intro h3 small{letter-spacing:.035em;text-transform:none;font-size:15px}
svg{width:53%;margin:3vw 0 0 4vw;display:block}
.line{border-top:1px solid #edc99655;padding:3vw 0 2vw}.line p{margin:0;font-size:17px}
.gallery{padding:0 7%;gap:1vw;grid-template-columns:1.1fr 1.6fr 1fr;grid-template-rows:19vw 17vw}
.gallery button{min-height:0;overflow:hidden}.gallery button:first-child{grid-row:1/3}.gallery button:last-child{grid-column:2/4}
.gallery img{height:100%;aspect-ratio:auto;transition:transform .5s}.gallery button:nth-child(4) img{object-position:center 9%}.gallery button:hover img{transform:scale(1.04)}
.caption{padding:1.3vw 0 5vw;color:#c6d1de;font-size:15px}.caption button{color:#efca91}
.project{padding:3vw 0;border-bottom:1px solid #ffffff26;display:grid;grid-template-columns:40% 54%;gap:6%}
.project img{aspect-ratio:1.83;object-position:50% 26%}.project h3{margin-top:16px}.play{position:relative;display:block}.play:after{content:'▶';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#10233bce;border:1px solid #fff9;border-radius:50%;padding:16px 20px}
figcaption{font:18px D;margin-top:14px}label{font-size:15px}.project details{margin-top:18px}.project details summary{cursor:pointer;color:#efca91}details a{display:block;padding:10px 0;font-size:15px;border-bottom:1px solid #ffffff30}
#about{justify-content:center;padding:7vw 0}#about img{width:35%;aspect-ratio:1;object-position:68% bottom}#about p{max-width:26em}footer{margin:0 7%;border-color:#edc99655}
dialog{background:#10243b;color:white;border:0;padding:20px;margin:auto;width:min(94vw,920px)}dialog::backdrop{background:#050d19ea}dialog img{height:57vh;object-fit:contain;aspect-ratio:auto}dialog nav{margin:16px 0}dialog p{font-size:16px;max-width:none;margin:12px 0}
@media(max-width:700px){section,.project{display:block;margin:0 5%;padding:32px 0}.intro{padding:34px 0;position:relative}.intro article,.intro summary{width:100%}.intro article{padding-bottom:30px}.intro h3,h3{font-size:32px}.intro h3 small{font-size:13px}.intro h2{max-width:70%}svg{position:absolute;width:26%;right:0;top:37px}h2{font-size:44px}.line{padding:30px 0 18px}.line p{margin-top:12px}.gallery{padding:0 5%;grid-template-columns:1fr 1fr;grid-template-rows:32vw 32vw 45vw;gap:2vw}.gallery button:last-child{grid-column:1/3}.caption{padding:15px 0 36px}.caption button{display:block;margin-top:12px}.project{padding:24px 0}.play{margin-top:24px}#about img{width:100%;aspect-ratio:1.5;margin-bottom:24px}footer{padding:32px 0}dialog nav{gap:8px}}
</style>
</div>
<div class="work-scroll"><div class="work-pin">
<section class="line" id="projects"><h2>Selected work<i>.</i></h2><p>I produce live events and create campaign assets before, during, and after each one, from launch copy and newsletters to live coverage and recap videos.</p></section>
<div class="work-strip" role="group" aria-label="Jump to a project">
 ${workOrder.map((i,j)=>`<a href="#chapter-${i+1}" ><img src="${workImages[i]}" loading="lazy" alt=""><span><small>0${j+1}</small> ${workNames[i]} ↘</span></a>`).join('')}
</div>
</div></div>
${read(__dirname+'/work-strip.html')}
${workOrder.map((i,position)=>{
 const name=workNames[i]
 const [, ...more]=vid[name]
 const {location,headline,body,roles,credit,poster}=chapters[i]
 return `<section class="project chapter" id="chapter-${i+1}">
 <article><small>0${position+1}　 /　 ${location}</small><h3>${name}<i>.</i></h3>
 <p>${headline}</p><button class="behind" aria-expanded="false" aria-controls="story-${i}">${i === 2 ? "Production process &amp; results" : "My role &amp; results"} <i>＋</i></button></article>
 <figure class="deck" aria-label="${name} videos" aria-roledescription="carousel">
  <div class="cards">${vid[name].map((item,j)=>{
    const title = !i && !j ? 'The Future Is Imagined' : item.title
    const caption = !i && !j ? 'Day 1 opening film · Cultivator' : item.subtitle
    const clip = !j && i!==1 ? (i?'haley-preview':'opening-preview') : item.id
    return `<a class="play screen" draggable="false" data-offset="${j}" data-caption="${caption}" href="https://youtu.be/${item.id}" aria-label="Play ${title} on YouTube, ${item.duration}">
      <video muted loop playsinline aria-hidden="true" preload="none" poster="/reel/${clip}.jpg" data-clip="/reel/${clip}.mp4"></video>
      <b><i aria-hidden="true"></i><em>${title}</em><small>${item.duration}</small></b></a>`
  }).join('')}</div>
  <div class="transport">
    <div class="track">${vid[name].map(item=>`<button type="button" aria-label="Show ${item.title}" title="${item.title}"></button>`).join('')}</div>
    <span></span>
    <button type="button" class="pause"></button>
  </div>
  <figcaption>${i?vid[name][0].subtitle:'Day 1 opening film · Cultivator'}</figcaption>
 </figure>
 <div class="story" id="story-${i}" hidden><img src="${poster}" loading="lazy" alt="${i === 2 ? 'Tangents Weekly thumbnail for Full Stack Energy with Stephen Barbour' : ''}">
 <article><small>My role</small><p>${body}</p><p class="outcome">${chapters[i].outcome}</p><label>${roles}</label><p class="by">${credit}</p>${i === 2 ? '<p>I built a news scanner for Tangents Daily that screens feeds for relevant stories and flags repeat coverage. A second workflow turns selected sources into drafts and a newsletter preview. The editor verifies the facts and publishes.</p>' : ''}<a href="https://www.youtube.com/${['playlist?list=PLLwxDBDGP_Js','@BitcoinPark/videos','@tangents_d/videos'][i]}">Watch the ${i?'channel':'summit'} ↗</a><details><summary>More from ${name}</summary>${more.map(x=>'<a href="https://youtu.be/'+x.id+'">'+x.title+' ↗<br><label>'+x.subtitle+' · '+x.duration+'</label></a>').join('')}</details></article></div></section>`
}).join('')}
<section class="line" id="work"><h2 style="white-space:nowrap">Vibes in practice<i>.</i></h2><p>Photos from events I’ve helped produce, classes I’ve taught, and places I’ve visited.</p></section>
<div class="gallery">${[pics.GFTS[0],pics.GFTS[1],pics.GFTS[11],pics.IF26[0]].map(x=>{
 const feature=x.src.endsWith('/if26-stage-feature.webp')
 const responsive=feature?' srcset="/portfolio/photos/if26-stage-feature-1200.webp 1200w, /portfolio/photos/if26-stage-feature.webp 2400w" sizes="(max-width:700px) 90vw, 60vw"':''
 return '<button onclick="showPhoto('+photos.indexOf(x)+')"><img loading="lazy" decoding="async" alt="'+x.alt+'" src="'+x.src+'"'+responsive+'></button>'
}).join('')}</div>
<section class="caption">Live experiences and moments I’ve captured.<button onclick="openArchive()">See more　→</button></section>
${read(__dirname+'/places.html')}
${read(__dirname+'/ai.html')}
${read(__dirname+'/experience.html')}
${read(__dirname+'/ending.html')}
<section class="intro" id="approach" tabindex="-1"><article><figure class="cinema"><img loading="lazy" data-index="0" src="/portfolio/photos/gfts-dinner.webp" alt="Guests gathering under warm lights at the Global Freedom Tech Summit dinner"><video muted playsinline loop preload="none" poster="/reel/soul.jpg" data-index="1" src="/reel/soul.mp4"></video><video muted playsinline loop preload="none" poster="/reel/time.jpg" data-index="2" src="/reel/time.mp4"></video></figure><small>Vibes Architecture</small><h2>It starts with<br>how it feels<i>.</i></h2>
<svg viewBox="0 0 400 350" fill="none" stroke="#ebbf7c">${Array.from({length:17},(_,n)=>'<path opacity="'+(1-n*.047)+'" transform="translate(200 227) rotate('+n*3+') scale('+Math.pow(.91,n)+') translate(-200 -227)" d="M200 16L17 333H383Z"/>').join('')}</svg></article>
<summary>
<section class="pillar"><h3><button type="button">Aura <small>Brand strategy</small></button></h3><p>The invitation makes the first promise. The light, music, and pace of the room should keep it.</p></section>
<section class="pillar"><h3><button type="button">Soul <small>Event planning &amp; production</small></button></h3><p>I plan the sessions and leave room for the conversations between them. Often that’s where two people decide to work together.</p></section>
<section class="pillar"><h3><button type="button">Time <small>Content production &amp; distribution</small></button></h3><p>A good question can outlast the event. I look for the moments worth sharing with someone who couldn’t be there.</p></section><button id="practice-toggle" aria-expanded="false" aria-controls="balance">Explore the practice</button></summary></section>
<section id="balance" hidden>
<article><img loading="lazy" decoding="async" src="/portfolio/photos/takeover-cowboy-hat.webp" alt="Gideon Powell speaking in front of the Texas flag at Bitcoin Takeover in Austin"><h2>Freedom technology<i>.</i></h2><p>I organize Austin Bitcoin Club and Sovereign AI Club. I’m drawn to people who want to hold their own money, run their own AI models, and teach each other how.</p><a href="https://jacklesser.me/freedom-tech">Explore freedom technology ↗</a></article>
<article class="practice"><img loading="lazy" decoding="async" src="/portfolio/photos/teaching-rooftop.webp" alt="Jack teaching a rooftop yoga class"><h2>Freedom from technology<i>.</i></h2><p>When I teach yoga, we put our phones away. We pay attention to the breath, the body, and the people sharing the space.</p><a href="https://jacklesser.me/freedom-from-tech">Explore the practice ↗</a></article>
</section>
${read(__dirname+'/closing.html').replace('SOCIAL_ICONS',socialRow[1])}
<dialog aria-label="Photo archive" id="viewer"><nav><button onclick="showPhoto(idx-1,collection)">← Prev</button><output></output><button onclick="showPhoto(idx+1,collection)">Next →</button><button onclick="viewer.close()">Close ×</button></nav><img id="large" alt="Selected photograph"><p id="info"></p><small id="eventName"></small></dialog>
<script>const photos=${JSON.stringify(photos.map(x=>{let d=details[x.src]||{};if(x.src.endsWith('/if26-02-IMG_4725.webp'))return ['/portfolio/photos/sf-twilight.webp','The Golden Gate Bridge at twilight.','San Francisco · 2026']
 return [x.src,d.bio||x.alt,[d.event,d.date].filter(Boolean).join(' · ')]}))};let idx=0,collection=photos,swipe
function showPhoto(n,items=photos){
 collection=items
 idx=(n+items.length)%items.length
 const [src,description,place]=items[idx]
 large.src=src
 large.alt=description
 info.textContent=description
 eventName.textContent=place
 viewer.querySelector('output').textContent=(idx+1)+' / '+items.length
 for(const button of viewer.querySelectorAll('nav button:not(:last-child)'))button.hidden=items.length===1
 if(!viewer.open)viewer.showModal()
}
viewer.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  showPhoto(idx+(e.key==='ArrowLeft'?-1:1),collection)
 }
}
large.ontouchstart=e=>{swipe=e.touches.length===1?e.touches[0]:null}
large.ontouchend=e=>{
 if(!swipe)return
 const end=e.changedTouches[0],dx=end.clientX-swipe.clientX
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(end.clientY-swipe.clientY))showPhoto(idx+(dx<0?1:-1),collection)
 swipe=null
}</script>`
const reelPlayer = '<iframe title="Jack Lesser | 2026 Reel" data-src="https://www.youtube-nocookie.com/embed/P1GTG0VrSxI?autoplay=1&amp;playsinline=1&amp;rel=0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
s=s.replace('REEL_PLAYER',reelPlayer)
s+=read(__dirname+'/spotlight.html')+read(__dirname+'/morph.html')+read(__dirname+'/shapes.html')+read(__dirname+'/approach.html')+read(__dirname+'/interactions.html')
s=s.replaceAll('Bitcoin Takeover','Takeover')
// Keep the portfolio metadata and icons from Next's static export.
const tags = read('out/index.html').match(/<meta (?:property|name)="(?:og:|twitter:|description|robots)[^>]*>|<link rel="(?:canonical|icon|apple-touch-icon)"[^>]*>/g)
s=s.replace('</head>', tags.join('\n')+'</head>')

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Jack Lesser",
  url: "https://jacklesser.me/",
  description: "I help organizations build their brands through content and live events.",
  sameAs: Array.from(socialRow[1].matchAll(/href="(https:\/\/[^"]+)"/g), match => match[1]),
}
s=s.replace('</head>', '<script type="application/ld+json">'+JSON.stringify(person).replace(/</g, '\\u003c')+'</script></head>')

const siteHead = `
<script async src="https://www.googletagmanager.com/gtag/js?id=G-WZ5S3RRH03"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-WZ5S3RRH03');
</script>
<script>
try {
  document.documentElement.classList.toggle('winter',localStorage.getItem('portfolio-theme') !== 'dark')
} catch { document.documentElement.classList.add('winter') }
</script>
<link rel="stylesheet" href="/season.css">
<script defer src="/season.js"></script>
 `
s=s.replace('</head>',siteHead+'</head>')
for(const photo of photos) fs.accessSync('out'+photo.src)
fs.writeFileSync('out/index.html',s+read(__dirname+'/flow.html')+read(__dirname+'/season.html')+read(__dirname+'/deck.html')+'</body></html>')

const architecture = read(__dirname+'/architecture.html')
  .replace('ARCHITECTURE_HEAD',siteHead + read(__dirname+'/architecture-style.html')
    .replace('BARLOW_FONT',asset('src/app/fonts/barlow-condensed-500.woff2'))
    .replace('DM_FONT',asset('src/app/fonts/dm-sans.woff2')))
  .replace('PARK_RESERVATIONS_DIAGRAM',read(__dirname+'/park-reservations.html'))
  .replace('MEDIA_ENGINE_DIAGRAM',read(__dirname+'/media-engine.html'))
  .replace('WRITERS_BLOCK_DIAGRAM',read(__dirname+'/writers-block.html'))
  .replace('STACK_DIAGRAMS',read(__dirname+'/stack-diagrams.html'))
fs.mkdirSync('out/architecture',{recursive:true})
fs.writeFileSync('out/architecture/index.html',architecture)

// Reuse the home navigation. The shared theme script supplies the switch on secondary pages.
const hireHeader = hero.match(/<header>[\s\S]*?<\/header>/)[0]
  .replace(/<button id="season".*?<\/button>/, '')
  .replaceAll('href="#','href="/#')
  .replace('href="/work-with-me/"','href="/work-with-me/" aria-current="page"')
const hire = read(__dirname+'/hire.html')
  .replace('REEL_PLAYER',reelPlayer)
  .replace('HIRE_HEADER',hireHeader)
  .replace('HIRE_HEAD',siteHead)
  .replace('BARLOW_FONT',asset('src/app/fonts/barlow-condensed-500.woff2'))
  .replace('DM_FONT',asset('src/app/fonts/dm-sans.woff2'))
  .replace('SOCIAL_ICONS',socialRow[1])
  .replace('SIGNATURE',read(__dirname+'/closing.html').match(/<svg viewBox="0 0 270 94"[\s\S]*?<\/svg>/)[0])
fs.mkdirSync('out/work-with-me',{recursive:true})
fs.writeFileSync('out/work-with-me/index.html',hire)
