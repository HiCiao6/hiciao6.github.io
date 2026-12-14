(()=>{
const {data, palette, owner, featured} = window.publications;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[–—-]+/g,'-');
const star='<span class="star" aria-label="Corresponding author" title="Haichao Hong is the corresponding author">✶</span>';
let yearly=false;
const expanded=new Set();
for(const p of data){
 const f=p.fields;
 p.search=normalize([p.au,palette[f.journal]?.[0]||'',...Object.values(f)].join(' '));
 p.code='@'+p.kind+'{'+p.key+',\n'+Object.entries(f).map(([k,v])=>'  '+k+' = {'+v+'}').join(',\n')+'\n}';
}

const people=new Map(),venueList=Object.keys(palette),years=[...new Set(data.map(p=>p.fields.year))].sort();
const [jgcd,taes]=featured;
$('years').style.setProperty('--year-count', Math.max(1, years.length));
const colors=[palette[jgcd]?.[1]||'#7f3e98',palette[taes]?.[1]||'#0869af','#428789','#acbfcd'];
const full=a=>a.split(', ').reverse().join(' ');
let mode='venue',pick='all',year='';
const article='article',conference='inproceedings';
document.querySelectorAll('[data-series]').forEach((btn,i)=>{
  btn.querySelector('i').style.setProperty('--c',colors[i]);
  if(i<2){
    btn.hidden=!palette[featured[i]];
    if(!btn.hidden)btn.lastChild.textContent=palette[featured[i]][0];
  }
});
for(const p of data){
 p.f=p.fields;p.y=p.f.year;p.venue=p.f.journal||p.f.booktitle;
 p.by=p.f.author.split(' and ');
 p.by.filter(a=>a!==owner).forEach(a=>{if(!people.has(a))people.set(a,[]);people.get(a).push(p)});
 p.color=palette[p.venue]?.[1]||'#445f7a';
 p.series=p.kind!==article?3:p.venue===jgcd?0:p.venue===taes?1:2;
 p.search+=' '+normalize(p.by.map(full).join(' '));
}
const peopleList=[...people.keys()].sort((a,b)=>people.get(b).length-people.get(a).length||a.localeCompare(b));
// Preserve the order in journals.json. Counts are labels, not sort keys.
const venues=venueList.map(v=>[v,data.filter(p=>p.venue===v).length]);
const count=kind=>data.filter(p=>p.kind===kind).length;
$('journals').textContent=count(article);$('confs').textContent=count(conference);
function matches(p){
 if(pick==='all')return true;
 if(mode==='author')return p.by.includes(pick);
 return pick===p.kind||pick===p.venue||(pick==='other'&&p.series===2);
}
function seriesLabel(){
 return mode==='author'?full(pick):pick==='all'?'All papers':pick===article?'Journal Papers':pick===conference?'Conference Papers':pick==='other'?'Other journals':pick;
}
const chart=$('years');
// Keep the newest column in view on first display, but respect manual scrolling.
let lastWidth=0;
function fitChart(){
 const width=chart.clientWidth;
 if(!width)return;
 const rem=parseFloat(getComputedStyle(document.documentElement).fontSize);
 const pitch=width/Math.max(1,years.length)/rem;
 const end=!lastWidth || chart.scrollLeft+width>=chart.scrollWidth-2;
 chart.dataset.labels=pitch>=2.25?'full':pitch>=1.55?'short':'alternate';
 chart.style.setProperty('--column-gap',Math.min(10,Math.max(2,(pitch-2)*4))+'px');
 chart.style.setProperty('--bar-inset',pitch<2.25?'1px':'3px');
 if(end || lastWidth!==width && !year)chart.scrollLeft=chart.scrollWidth;
 if(lastWidth!==width && year){
   const selected=chart.querySelector('[aria-pressed=true]');
   if(selected)chart.scrollLeft+=selected.getBoundingClientRect().left-chart.getBoundingClientRect().left-width/2+selected.offsetWidth/2;
 }
 lastWidth=width;
}
new ResizeObserver(fitChart).observe(chart);
function yearChart(subset){
 const counts=new Map(years.map(y=>[y,colors.map(()=>0)]));
 for(const p of subset)counts.get(p.y)[p.series]++;
 const totals=years.map(y=>counts.get(y).reduce((a,b)=>a+b,0));
 const peak=Math.max(1,...totals);
 // The entire chart shares one scale. Above 30, merge adjacent papers by series.
 const gap=peak>30?0:peak<=12?2:peak<=20?1:.5;
 chart.style.setProperty('--stripe-gap',gap+'px');
 const left=chart.scrollLeft;
 chart.innerHTML=years.map((y,i)=>{
   const n=totals[i],desc=y+' · '+n+(n===1?' paper':' papers');
   const strips=counts.get(y).map((count,j)=>{
     if(!count)return '';
     const stripe='<span class="strip" style="--stripe:'+colors[j]+';--weight:'+(peak>30?count:1)+'"></span>';
     return peak>30?stripe:stripe.repeat(count);
   }).join('');
   return '<button class="yearBtn" data-year="'+y+'" title="'+desc+'" aria-pressed="'+(year===y)+'" aria-label="'+desc+'" '+(!n&&year!==y?'disabled':'')+'><span class="bars"><span class="year-stack" style="--share:'+100*n/peak+'%">'+strips+'</span></span><span class="year-label"><span class="century">'+y.slice(0,2)+'</span>'+y.slice(2)+'</span></button>';
 }).join('');
 chart.scrollLeft=left;
 fitChart();
 const read=()=>{
   const dates=years.filter(y=>subset.some(p=>p.y===y));
   const span=dates.length?dates[0]+(dates.length>1?'–'+dates.at(-1):''):'';
   const n=year?subset.filter(p=>p.y===year).length:subset.length;
   $('yearRead').textContent=n+(n===1?' paper':' papers')+(span?' · '+(year||span):'');
 };
 read();
 for(let b of $('years').children){
   b.onfocus=b.onmouseenter=()=>{$('yearRead').textContent=b.title};
   b.onblur=b.onmouseleave=read;
   b.onclick=()=>{year=year===b.dataset.year?'':b.dataset.year;render();$('years').querySelector('[data-year="'+b.dataset.year+'"]').focus({preventScroll:true})};
 }
}
function option(val,label,n,color){
 return '<button class="option" data-pick="'+esc(val)+'" aria-pressed="'+(pick===val)+'" '+(color?'style="--color:'+color+'"':'')+'>'+(color?'<span class="tick"></span>':'')+'<span class="nm">'+esc(label)+'</span><span class="qty">'+n+'</span></button>';
}
function personList(){
 const names=peopleList.filter(a=>normalize(full(a)).includes(normalize($('personFinder').value)));
 $('people').innerHTML=names.map(a=>option(a,full(a),people.get(a).length)).join('')||'<p class="hint">No matching coauthors.</p>';
}
function sidebar(){
 document.body.dataset.mode=mode;
 document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 const f=$('facets');
 if(mode==='venue'){
   f.innerHTML=option('all','All papers',data.length)+option(article,'Journal papers',count(article))+option(conference,'Conference papers',count(conference))+
   '<div class="sideGroup"><h3>By journal</h3>'+venues.map(([v,n])=>option(v,palette[v][0],n,palette[v][1])).join('')+'</div>';
   f.querySelectorAll('[data-pick]').forEach(b=>b.title=b.dataset.pick.length>15?b.dataset.pick:b.querySelector('.nm').textContent);
 }else{
   f.innerHTML=option('all','All papers',data.length)+'<input id="personFinder" type="search" placeholder="Find a coauthor" aria-label="Find a coauthor"><div class="authorIndex" id="people"></div>';
   $('personFinder').oninput=personList;
   personList();
   const sel=$('people').querySelector('[aria-pressed=true]');
   if(sel)$('people').scrollTop=Math.max(0,sel.offsetTop-$('people').offsetTop-75);
 }
}
function showChooser(on){
 $('facets').classList.toggle('show',on);$('chooser').setAttribute('aria-expanded',String(on));
 $('chooser').textContent=on?'Close −':mode==='author'?'Coauthor +':'Filter +';
}
function select(m,v){
 mode=m;pick=v;year='';$('query').value='';
 sidebar();showChooser(false);render();
}
function authorLine(p){
 const names=p.au.replace(/(\.✶?), (?=[^,]+, )/g,'$1|').replace(/(\.✶?) & /g,'$1|& ').split('|');
 return names.map((a,i)=>{
   const who=p.by[i],prefix=a.startsWith('& ')?'&amp; ':'';
   const label=esc(a.replace(/^& /,'').replace('✶',''));
   const comma=i<names.length-1 && !(names.length===2&&!p.au.includes(', & '));
   const link=who===owner?'<span class="me">'+label+(a.includes('✶')?star:'')+'</span>':'<button class="authorButton '+(pick===who?'picked':'')+'" title="Papers with '+esc(full(who))+'" data-person="'+esc(who)+'">'+label+'</button>';
   return '<span class="author">'+prefix+link+(comma?',':'')+'</span>';
 }).join(' ');
}
function publication(p){
 const f=p.fields,k=esc(p.key),open=expanded.has(k);
 const name=esc(f.journal||f.booktitle),color=palette[f.journal]?.[1]||'#375b6f';
 const url=f.doi?'https://doi.org/'+f.doi:f.url;
 const t=esc(f.title.replaceAll('--','–'));
 const title=url?'<a class="title" href="'+esc(url)+'" target="_blank" rel="noopener">'+t+'</a>':'<span class="title">'+t+'</span>';
 const vol=f.volume?f.volume+(f.number?'('+f.number+')':''):'';
 const details=[vol,(f.pages||'').replace(/-+/g,'–')].filter(Boolean).join(', ');

 const pubyear=yearly?'':'&nbsp;<span class="pubyear">('+p.y+')</span>';
 const venue=f.journal?'<button class="venue" data-j="'+name+'" title="Papers in '+name+'">'+name+'</button>':'<i>'+name+'</i>';
 return '<li style="--tone:'+color+'" data-key="'+k+'" id="paper-'+k+'"><div class="record"><div class="info">'+title+
 '<div class="meta"><span class="names">'+authorLine(p)+pubyear+'</span> <span class="location">'+venue+(details?', <span class="details">'+esc(details)+'</span>':'')+'</span></div></div>'+
 (p.show_bibtex===false?'':'<button class="bibBtn" aria-expanded="'+open+'" aria-controls="bib-'+k+'" aria-label="BibTeX for '+t+'">[BibTeX]</button>')+'</div>'+(p.show_bibtex===false?'':
 '<div class="bib" id="bib-'+k+'" '+(open?'':'hidden')+'><div class="bibhead"><b>BibTeX</b><button class="copy" aria-live="polite">Copy BibTeX</button></div><pre>'+esc(p.code)+'</pre></div>')+'</li>';
}

function render(){
 const q=$('query').value.trim(),terms=normalize(q).split(/\s+/);
 const all=data.filter(p=>matches(p)&&terms.every(t=>p.search.includes(t)));
 const items=all.filter(p=>!year||p.y===year);
 yearChart(all);
 $('byYear').setAttribute('aria-pressed',String(yearly));
 $('byCategory').setAttribute('aria-pressed',String(!yearly));
 const groups=new Map();
 for(const p of items){
   const label=yearly?p.y:p.kind===article?'Journal Papers':'Conference Papers';
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push(p);
 }
 const labels=[...groups.keys()];
 if(yearly)labels.sort((a,b)=>Number(b)-Number(a));
 $('results').innerHTML=labels.map(label=>{
   const group=groups.get(label);
   const total=yearly?group.length+(group.length===1?' paper':' papers'):'('+group.length+')';
   return '<section><div class="line"><h2>'+esc(label)+' <span class="count">'+total+'</span></h2></div><ol role="list">'+group.map(publication).join('')+'</ol></section>';
 }).join('');
 const selection=[pick!=='all'?(mode==='author'?'With '+full(pick):seriesLabel()):'',year,q?'“'+q+'”':''].filter(Boolean);
 $('empty').hidden=!!items.length;
 $('active').hidden=!selection.length||!items.length;
 $('selection').textContent=selection.join('  ·  ');
 $('summary').textContent=items.length+' of '+data.length+' papers';
}
function reset(){yearly=document.body.dataset.page==='publication_year';select('venue','all')}
$('reset').onclick=$('clear').onclick=()=>select(mode,'all');
$('byCategory').onclick=()=>{yearly=false;render()};
$('byYear').onclick=()=>{yearly=true;render()};
$('query').oninput=render;
$('chooser').onclick=()=>showChooser(!$('facets').classList.contains('show'));
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>{
 const m=b.dataset.mode;if(mode===m)return;mode=m;pick='all';sidebar();showChooser(m==='author'&&matchMedia('(max-width:51rem)').matches);render();window.scrollTo(0,0);
});
$('facets').onclick=e=>{
 const b=e.target.closest('button[data-pick]');
 if(!b)return;
 select(mode,b.dataset.pick);window.scrollTo(0,0);
};
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>select('venue',b.dataset.kind));
document.querySelectorAll('[data-series]').forEach(b=>b.onclick=()=>{const v=[jgcd,taes,'other',conference][b.dataset.series];select('venue',pick===v?'all':v)});
$('results').addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.person||b.dataset.j){
    if(b.dataset.person)select('author',b.dataset.person);else select('venue',b.dataset.j);
    window.scrollTo(0,0);return;
 }
 if(b.classList.contains('copy')){
    const code=b.closest('.bib').querySelector('pre');
    try{await navigator.clipboard.writeText(code.textContent);b.textContent='Copied'}
    catch{
      const range=document.createRange(),selection=getSelection();
      range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);
      let ok=false;try{ok=document.execCommand('copy')}catch{}
      if(ok)selection.removeAllRanges();b.textContent=ok?'Copied':'Selected — press Ctrl/Cmd+C';
    }
    setTimeout(()=>b.textContent='Copy BibTeX',2200);return;
 }
 const key=b.closest('li').dataset.key,el=$(b.getAttribute('aria-controls'));
 el.hidden=!el.hidden;
 b.setAttribute('aria-expanded',String(!el.hidden));
 if(el.hidden)expanded.delete(key);else expanded.add(key);
});
reset();
})();
