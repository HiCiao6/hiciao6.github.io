(() => {
  // Retire listeners when the optional, single-file preview changes page.
  window.pageListeners?.abort();
  window.pageListeners = new AbortController();
  const {signal} = window.pageListeners;
  const nav = document.querySelector('.section-index nav');
  if (nav) {
    const links = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({
      link, section: document.getElementById(link.hash.slice(1))
    })).filter(item => item.section);
    function highlight(){
      const visible = links.filter(({section}) => !section.hidden);
      let current = visible[0];
      for(const row of visible){
        if(row.section.getBoundingClientRect().top > 60) break;
        current = row;
      }
      if(window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight-2){
        const anchor = location.hash.split('/').pop().replace(/^#/, '');
        current = visible.find(item => item.section.id === anchor &&
          item.section.getBoundingClientRect().top >= 0) || visible.at(-1);
      }
      for(const item of links){
        if(item === current) item.link.setAttribute('aria-current','location');
        else item.link.removeAttribute('aria-current');
      }
    }
    for (const event of ['scroll','hashchange','resize']) {
      window.addEventListener(event, highlight, {passive:true,signal});
    }
    nav.addEventListener('indexchange', highlight, {signal});
    highlight();
  }
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('details')) target.open=true;
  }
  window.addEventListener('hashchange', reveal, {signal});
  reveal();

  const copy = document.getElementById('copy-form');
  if (copy) copy.onclick = async () => {
    const box = document.getElementById('application');
    try {
      await navigator.clipboard.writeText(box.textContent);
      copy.textContent = '已复制';
    } catch {
      const range = document.createRange(), selection = getSelection();
      range.selectNodeContents(box);
      selection.removeAllRanges();
      selection.addRange(range);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      if (ok) selection.removeAllRanges();
      copy.textContent = ok ? '已复制' : '已选中，请手动复制';
    }
    setTimeout(() => copy.textContent='复制申请表', 2500);
  };
})();
