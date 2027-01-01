// Solo para los contextos desechables creados por Playwright en la sala de ensayo.
const assert=require('node:assert/strict');
function capture(pages){
  return Promise.all(pages.map(p=>p.evaluate(async()=>{
    if(window.FIREBASE_CONFIG?.projectId!=='arcade-welcome-trip-v2')throw Error('laboratorio');
    const sdk='https://www.gstatic.com/firebasejs/12.6.0/firebase-';
    const {getApp}=await import(sdk+'app.js'),{getAuth}=await import(sdk+'auth.js');
    const auth=getAuth(getApp('welcome-trip-ensayo'));
    await auth.authStateReady();
    if(!auth.currentUser?.isAnonymous)throw Error('Se requiere una cuenta de ensayo');
    return auth.currentUser.uid;
  })));
}
async function cleanup(pages,expected){
  const results=await Promise.allSettled(pages.map((p,index)=>p.evaluate(async uid=>{
    if(window.FIREBASE_CONFIG?.projectId!=='arcade-welcome-trip-v2')return 'otro proyecto';
    const sdk='https://www.gstatic.com/firebasejs/12.6.0/firebase-';
    // Al volver a un pase cerrado puede no existir la app de Firebase en la página.
    // Recuperar solo la sesión local previa, sin dar de alta otro usuario.
    const core=await import(sdk+'app.js'),{getAuth,deleteUser}=await import(sdk+'auth.js');
    const name='welcome-trip-ensayo';
    const app=core.getApps().find(v=>v.name===name)||core.initializeApp(window.FIREBASE_CONFIG,name);
    const auth=getAuth(app);await auth.authStateReady();
    const user=auth.currentUser;
    if(!user)return 'sin sesión';
    if(!user.isAnonymous||uid&&user.uid!==uid)return 'cuenta distinta';
    try{
      await deleteUser(user);
    }catch(e){
      if(e.code==='auth/network-request-failed')await deleteUser(user);
      else return /^auth\/[a-z-]+$/.test(e.code)?e.code:'error de eliminación';
    }
    return auth.currentUser===null?'ok':'sesión abierta';
  },expected?.[index])));
  const states=results.map(item=>item.status==='fulfilled'?item.value:'sin respuesta');
  if(expected){
    console.log('Limpieza de cuentas de laboratorio',states.join(' · '));
    assert.ok(states.every(state=>state==='ok'),'La eliminación de una cuenta de ensayo no se pudo confirmar');
  }
  return states.filter(s=>s==='ok').length;
}
module.exports={capture,cleanup};
