import {describe,it,expect} from 'vitest'
import {easeStoryProgress,storyChapter,storyCardMotion} from '../src/lib/scrollStory'
describe('learning story motion',()=>{
  it('holds the card still for most of each chapter',()=>{
    for(let i=0;i<5;i++){
      expect(storyCardMotion((i+.5)/5,i)).toEqual({opacity:1,y:0})
    }
  })
  it('cross-fades continuously and never leaves a missing card',()=>{
    for(let i=0;i<=1000;i++){
      const p=i/1000
      const sum=[0,1,2,3,4].reduce((t,x)=>t+storyCardMotion(p,x).opacity,0)
      expect(sum).toBeCloseTo(1,7)
    }
    expect(storyCardMotion(.2,0).opacity).toBeCloseTo(.5)
    expect(storyCardMotion(.2,1).opacity).toBeCloseTo(.5)
  })
  it('does not oscillate at a chapter boundary',()=>{
    let step=storyChapter(.19,-1)
    for(const p of [.201,.199,.202,.198,.203]){step=storyChapter(p,step);expect(step).toBe(0)}
    expect(storyChapter(.22,step)).toBe(1)
    expect(storyChapter(.199,1)).toBe(1)
    expect(storyChapter(.18,1)).toBe(0)
  })
  it('eases monotonically and settles to the real scroll position',()=>{
    let p=0
    for(let i=0;i<80;i++){const next=easeStoryProgress(p,.8,16.67);expect(next).toBeGreaterThanOrEqual(p);expect(next).toBeLessThanOrEqual(.8);p=next}
    expect(p).toBe(.8)
    let a=0,b=0
    for(let i=0;i<12;i++)a=easeStoryProgress(a,1,1000/60)
    for(let i=0;i<6;i++)b=easeStoryProgress(b,1,1000/30)
    expect(a).toBeCloseTo(b,7)
  })
})
