(() => {
  const search = document.querySelector('.directory-search input');
  if (!search) return;
  const fold = text => text.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[-–—]/g,' ');
  const nav=search.closest('nav');
  const sections = [...nav.querySelectorAll('a[href^="#"]')].map(link => {
    const section=document.getElementById(link.hash.slice(1));
    const heading=section.querySelector('h2').textContent;
    const members=[...section.querySelectorAll('.team-card')].map(el=>{
      const summary=el.querySelector('.team-summary');
      const labels=[...summary.querySelectorAll('h3, .team-meta, .team-tags span, .team-meta-item, .team-destination-value, .year-stamp')];
      return {el, key:fold([heading, ...labels.map(n=>n.textContent), summary.querySelector('h3').title].join(' '))};
    });
    return {section,members,link};
  });
  const empty=document.querySelector('.directory-empty');
  function filter(){
    const query=fold(search.value.trim()).split(/\s+/).filter(Boolean);
    for (const {section,members,link} of sections){
      let found=0;
      for (const {el,key} of members){
        el.hidden=!query.every(word=>key.includes(word));
        if(!el.hidden)found++;
      }
      link.hidden=section.hidden=found===0 && query.length>0;
      link.querySelector('span').textContent=found;
    }
    empty.hidden=sections.some(({section})=>!section.hidden);
    nav.dispatchEvent(new Event('indexchange'));
  }
  search.addEventListener('input',filter);
  empty.querySelector('button').onclick=()=>{search.value='';filter();search.focus()};
})();
