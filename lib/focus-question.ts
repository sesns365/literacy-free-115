export function focusQuestion(heading:HTMLElement|null){
 if(!heading)return;
 heading.focus({preventScroll:true});
 const card=heading.closest<HTMLElement>('.question-card,.literacy-game')||heading;
 const dialog=heading.closest<HTMLElement>('.teacher-student-preview');
 if(dialog){
  const toolbar=dialog.querySelector<HTMLElement>('.teacher-preview-toolbar');
  const top=toolbar?.getBoundingClientRect().bottom??dialog.getBoundingClientRect().top;
  dialog.scrollTo({top:Math.max(0,dialog.scrollTop+card.getBoundingClientRect().top-top-16),behavior:'auto'});
 }else window.scrollTo({top:Math.max(0,window.scrollY+card.getBoundingClientRect().top-16),behavior:'auto'});
}
