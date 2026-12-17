(function(){
  const data=window.BOOK_CONTENT;
  const readerPage=document.querySelector('#reader-book-page');
  if(!readerPage)return;
  if(!data||!Array.isArray(data.blocks)){
    readerPage.textContent='Le livre ne peut pas être affiché pour le moment.';
    return;
  }

  const chapter=document.querySelector('#reader-chapter');
  const counter=document.querySelector('#reader-counter');
  const previous=document.querySelector('#reader-prev');
  const next=document.querySelector('#reader-next');
  let pages=[];
  let current=0;

  function makeBlock(block){
    const node=document.createElement(block.type==='heading'?'h2':'p');
    node.textContent=block.text;
    if(block.type==='heading'){
      node.className=/^20\d\d$/.test(block.text)?'ch-year':'ch-h';
      if(node.className==='ch-h')node.dataset.readerTitle=block.text;
    }else if(block.type==='chapter')node.className='ch-chapter';
    else if(block.type==='ornament'){node.className='ch-sep';node.setAttribute('aria-hidden','true');}
    else if(block.type==='list')node.className='ch-p book-list';
    else node.className='ch-p';
    return node;
  }

  function paginate(){
    const style=getComputedStyle(readerPage);
    const innerWidth=readerPage.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const maxHeight=readerPage.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-8;
    const measure=document.createElement('div');
    measure.className='reader-page-content book-reader-content';
    Object.assign(measure.style,{position:'fixed',left:'-10000px',top:'0',width:innerWidth+'px',minHeight:'0',height:'auto',visibility:'hidden',pointerEvents:'none'});
    document.body.append(measure);
    pages=[{kind:'cover',title:'Couverture'}];
    let blocks=[];
    let runningTitle='Introduction';
    const save=()=>{if(blocks.length){pages.push({kind:'text',title:runningTitle,blocks});blocks=[];measure.replaceChildren();}};

    for(const block of data.blocks){
      if(block.type==='chapter'||(block.type==='heading'&&(!/^20\d\d$/.test(block.text))))save();
      if(block.type==='heading'&&/^20\d\d$/.test(block.text))runningTitle=block.text;
      else if(block.type==='heading')runningTitle=block.text;
      const node=makeBlock(block);
      measure.append(node);
      if(measure.scrollHeight>maxHeight&&blocks.length){
        measure.removeChild(node);
        save();
        measure.append(node);
      }
      blocks.push(block);
    }
    save();
    pages.push({kind:'back',title:'Quatrième de couverture'});
    measure.remove();
    current=Math.min(current,pages.length-1);
    showPage(current,1,false);
  }

  function showPage(index,direction=1,animate=true){
    current=Math.max(0,Math.min(pages.length-1,index));
    const page=pages[current];
    chapter.textContent=page.title||data.title;
    counter.textContent=`${current+1} / ${pages.length}`;
    readerPage.replaceChildren();
    readerPage.classList.remove('reader-page-enter-left','reader-page-enter-right','reader-cover-page');
    const content=document.createElement('div');
    content.className='reader-page-content book-reader-content';
    if(page.kind==='cover'||page.kind==='back'){
      readerPage.classList.add('reader-cover-page');
      const image=document.createElement('img');
      image.src=page.kind==='cover'?data.cover:data.backCover;
      image.alt=page.kind==='cover'?'Couverture du livre': 'Quatrième de couverture du livre';
      content.append(image);
    }else{
      page.blocks.forEach(block=>content.append(makeBlock(block)));
    }
    readerPage.append(content);
    if(animate){void readerPage.offsetWidth;readerPage.classList.add(direction<0?'reader-page-enter-left':'reader-page-enter-right');}
    previous.disabled=current===0;
    next.disabled=current===pages.length-1;
    readerPage.scrollTop=0;
  }

  previous.addEventListener('click',()=>showPage(current-1,-1));
  next.addEventListener('click',()=>showPage(current+1,1));
  document.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.key==='ArrowLeft'){event.preventDefault();showPage(current-1,-1);}
    if(event.key==='ArrowRight'){event.preventDefault();showPage(current+1,1);}
  });
  let resizeTimer;
  window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(paginate,180);});
  if(document.fonts?.ready)document.fonts.ready.then(paginate);else requestAnimationFrame(paginate);
})();
