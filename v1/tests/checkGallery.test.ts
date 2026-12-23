import {describe,it,expect} from 'vitest'
import {gradeGallery,nearestGap} from '../src/lib/checkGallery'
import {validEmail} from '../src/lib/storage'
describe('gallery measurement grading',()=>{
 it('starter fails both width and overflow; spacing passes',()=>{const r=gradeGallery({width:474,viewport:390,horizontalOverflow:84,gap:16,visibleCards:4});expect(r.checks.map(c=>c.passed)).toEqual([false,false,true]);expect(r.message).toContain('474px')})
 it('a flexible layout passes all 3',()=>{const r=gradeGallery({width:390,viewport:390,horizontalOverflow:0,gap:16,visibleCards:4});expect(r.passed).toBe(true);expect(r.message).toBe('Fits the screen. 390px = 390px.')})
 it('gap must be at least 12px',()=>expect(gradeGallery({width:390,viewport:390,horizontalOverflow:0,gap:8,visibleCards:4}).checks.map(c=>c.passed)).toEqual([true,true,false]))
 it('hidden cards cannot pass',()=>expect(gradeGallery({width:0,viewport:390,horizontalOverflow:0,gap:16,visibleCards:0}).passed).toBe(false))
 it('actual horizontal/vertical edge spacing and overlaps',()=>{const r=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});expect(nearestGap([r(0,0,100,100),r(116,0,100,100),r(0,116,100,100)])).toBe(16);expect(nearestGap([r(0,0,100,100),r(96,0,100,100)])).toBe(-1)})
 it('validates waitlist email',()=>{expect(validEmail('learner@example.com')).toBe(true);expect(validEmail('learner@')).toBe(false);expect(validEmail('invalid')).toBe(false)})
})
