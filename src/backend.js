// Everything the app needs from Firebase: sign-in, data, staff accounts, backups.
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,signOut} from 'firebase/auth';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,connectFirestoreEmulator,doc,collection,getDoc,getDocs,onSnapshot,writeBatch,increment,terminate,clearIndexedDbPersistence} from 'firebase/firestore';

const cfg=window.BIOMEN_CONFIG||{},ready=!!(cfg.apiKey&&cfg.projectId),emu=cfg.emulator;
let app,auth,fs,batch=null;
if(ready){
  app=initializeApp(cfg);auth=getAuth(app);auth.languageCode='ru';
  fs=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
  if(emu){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(fs,'127.0.0.1',8080)}
}
const mail=l=>{l=l.trim().toLowerCase();return l.includes('@')?l:l+'@biomen.staff'};
// {items:{a:1}} becomes 'items.a':1, so one field changes and its neighbours stay
const flat=(o,p='',r={})=>{for(const k in o){const v=o[k];if(v&&v.constructor===Object&&Object.keys(v).length)flat(v,p+k+'.',r);else r[p+k]=v}return r};
const snap=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:{fromCache:s.metadata.fromCache&&navigator.onLine}});
const put=f=>{if(batch){f(batch);return Promise.resolve()}const b=writeBatch(fs);f(b);return b.commit()};
const ref=path=>{const d=doc(fs,path);return{id:d.id,
  set:v=>put(b=>b.set(d,v)),update:v=>put(b=>b.update(d,flat(v))),delete:()=>put(b=>b.delete(d)),
  onSnapshot:(f,e)=>onSnapshot(d,{includeMetadataChanges:true},s=>f(snap(s)),e)}};
const db={doc:ref,inc:increment,
  collection:c=>({doc:()=>ref(doc(collection(fs,c)).path),
    onSnapshot:(f,e)=>onSnapshot(collection(fs,c),{includeMetadataChanges:true},s=>f({docs:s.docs.map(snap),metadata:{fromCache:s.metadata.fromCache&&navigator.onLine}}),e)}),
  begin(){batch=writeBatch(fs)},
  drop(){batch=null},
  // all changes of one action are saved together or not at all; offline they wait on the phone
  async commit(){const w=batch.commit();batch=null;w.catch(e=>console.error(e));
    const wait=new Promise(r=>setTimeout(r,navigator.onLine?5000:60,'later'));return Promise.race([w.then(()=>'ok'),wait])}};

window.API={ready,db,
  onUser:f=>onAuthStateChanged(auth,f),
  signIn:(l,p)=>signInWithEmailAndPassword(auth,mail(l),p),
  reset:l=>sendPasswordResetEmail(auth,mail(l)),
  async signOut(){await signOut(auth);try{await terminate(fs);await clearIndexedDbPersistence(fs)}catch(e){}location.reload()},
  // the rules let only the owner read meta/owner, so the server decides who is who
  async role(uid){const key='bm_role_'+uid;const keep=r=>{try{localStorage.setItem(key,r)}catch(e){}return r};
    try{await getDoc(doc(fs,'meta/owner'));return keep('owner')}catch(e){
      if(e.code!=='permission-denied'){let r=null;try{r=localStorage.getItem(key)}catch(x){}if(r)return r;throw e}
      const m=await getDoc(doc(fs,'members/'+uid));return keep(m.exists()&&m.data().active===true?'staff':'none')}},
  // a second app instance creates the account, so the owner stays signed in
  async addStaff(name,login,pass){const two=initializeApp(cfg,'two'+Date.now());try{const a=getAuth(two);if(emu)connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});
      const u=(await createUserWithEmailAndPassword(a,mail(login),pass)).user;const b=writeBatch(fs);
      b.set(doc(fs,'members/'+u.uid),{name,login:login.trim().toLowerCase(),active:true,created:Date.now()});b.set(doc(fs,'staff/'+u.uid),{name});await b.commit()}finally{await deleteApp(two)}},
  async backup(uid){const docs={},take=async c=>{const s=await getDocs(collection(fs,c));for(const d of s.docs)docs[d.ref.path]=d.data();return s.docs};
    for(const c of ['products','costs','points','sales','moves','members','data/users/'+uid])await take(c);
    for(const d of await take('staff'))await take('staff/'+d.id+'/sales');return{app:'biomen',v:1,saved:new Date().toISOString(),docs}},
  async restore(file,uid){const ok=/^(products|costs|points|sales|moves|members|staff)\/[^/]+$|^staff\/[^/]+\/sales\/[^/]+$|^data\/users\/[^/]+\/[^/]+$/;
    const all=Object.entries(file.docs).map(([p,v])=>[p.replace(/^data\/users\/[^/]+\//,'data/users/'+uid+'/'),v]);
    if(file.app!=='biomen'||all.some(([p,v])=>!ok.test(p)||!v||typeof v!=='object'))throw Error('bad file');
    for(let i=0;i<all.length;i+=400){const b=writeBatch(fs);for(const[p,v]of all.slice(i,i+400))b.set(doc(fs,p),v);await b.commit()}return all.length}
};
