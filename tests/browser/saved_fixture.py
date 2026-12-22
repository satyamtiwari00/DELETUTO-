"""Create synthetic pre-launch saved workspace records for recovery regression tests."""
def seed_saved(page, base, ids):
    page.goto(base+'/app')
    page.evaluate("""ids => {
      const state=JSON.parse(localStorage.getItem('doloop:v1')) || {v:1,settings:{displayName:'',language:'en',demoMode:false},progress:{},chats:{}};
      for(const id of ids){ const at=new Date().toISOString();
        if(!state.progress[id]) state.progress[id]={challengeId:id,status:'in_progress',startedAt:at,updatedAt:at,stepsDone:[],notes:'',hintsRevealed:0,submissions:[],evaluations:{},visibility:'private',events:[{type:'started',at}]};
      }
      localStorage.setItem('doloop:v1',JSON.stringify(state));
    }""",ids)
    page.reload()
