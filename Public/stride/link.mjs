export async function connect(){
 const [{auth,db},f]=await Promise.all([import('/src/account-firebase.js'),import('https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js')]);
 await auth.authStateReady();
 const u=auth.currentUser;
 if(!u||u.isAnonymous)throw Error("Sign in to Nova to play online");
 const ref=p=>f.ref(db,p.startsWith('/')?p.slice(1):'novaRoyale/'+p);
 let offset=0;
 f.onValue(f.ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0);
 return {uid:u.uid,now:()=>Date.now()+offset,
 update:(p,v)=>f.update(ref(p),v),
 transact:(p,fn)=>f.runTransaction(ref(p),fn,{applyLocally:false}),
 get:async p=>(await f.get(ref(p))).val(),
 set:(p,v)=>f.set(ref(p),v),
 watch:(p,fn,error)=>f.onValue(ref(p),s=>fn(s.val()||{}),error),
 disconnect:p=>f.onDisconnect(ref(p)).remove(),
 change:(p,fn,error)=>f.onChildChanged(ref(p),s=>fn(s.val(),s.key),error),
 add:(p,fn,error)=>f.onChildAdded(ref(p),s=>fn(s.val(),s.key),error),
 push:(p,v)=>f.push(ref(p),v)
 };
}
