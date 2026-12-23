export type Criterion = {id: 'fit'|'overflow'|'gap'; label:string}
export type Challenge={id:string; title:string; brief:string; starterCode:string; criteria:Criterion[];hints:string[];successMessage:string}
export const galleryChallenge:Challenge={
 id:'mobile-photo-gallery',
 title:'Fix the mobile photo gallery',
 brief:'The gallery looks fine on desktop, but it overflows on a 390px phone screen. Fix the CSS so every photo fits without horizontal scrolling.',
 starterCode:`.gallery {
  display: grid;
  grid-template-columns: 220px 220px;
  gap: 16px;
  padding: 9px;
}`,
 criteria:[{id:'fit',label:'Gallery width fits inside 390px'},{id:'overflow',label:'No horizontal overflow'},{id:'gap',label:'Gap between cards is at least 12px'}],
 hints:['Fixed pixel columns do not shrink on small screens.','Try grid-template-columns: 1fr 1fr.','You can also use one column for a safer mobile layout.'],
 successMessage:'Fits the screen. 390px = 390px.',
}
export const fixedExample=galleryChallenge.starterCode.replace('220px 220px','1fr 1fr')
export const challenges=[galleryChallenge.title,'Make a navbar responsive','Fix button contrast and tap size','Build a pricing card from a brief','Fix a form that breaks on mobile']
