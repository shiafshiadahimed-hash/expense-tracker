import {sql,ensureDB,hashPass,verifyPass,signCookie,clearCookie,currentUser,pub,body} from './_lib.js';
export default async function handler(req,res){
 try{ await ensureDB();
  if(req.method==='GET'){const u=await currentUser(req);return res.status(200).json({user:pub(u)});}
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  const b=body(req);
  if(b.action==='logout'){clearCookie(res);return res.json({ok:true});}
  if(b.action==='register'){
    const name=String(b.name||'').trim(),email=String(b.email||'').trim().toLowerCase(),pass=String(b.password||'');
    if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pass.length<6)return res.status(400).json({error:'invalid'});
    const ex=await sql`SELECT id FROM users WHERE email=${email}`;
    if(ex.length)return res.status(409).json({error:'exists'});
    const rows=await sql`INSERT INTO users(name,email,pass,role) VALUES(${name},${email},${hashPass(pass)},'user') RETURNING id,name,email,role`;
    signCookie(res,rows[0]);return res.json({user:pub(rows[0])});}
  if(b.action==='login'){
    const email=String(b.email||'').trim().toLowerCase(),pass=String(b.password||'');
    const rows=await sql`SELECT * FROM users WHERE email=${email}`;
    if(!rows.length||!verifyPass(pass,rows[0].pass))return res.status(401).json({error:'wrong'});
    signCookie(res,rows[0]);return res.json({user:pub(rows[0])});}
  const u=await currentUser(req); if(!u)return res.status(401).json({error:'unauthorized'});
  if(b.action==='updateProfile'){
    const name=String(b.name||'').trim(); if(!name)return res.status(400).json({error:'invalid'});
    const rows=await sql`UPDATE users SET name=${name} WHERE id=${u.id} RETURNING id,name,email,role`;
    return res.json({user:pub(rows[0])});}
  if(b.action==='changePassword'){
    const rows=await sql`SELECT pass FROM users WHERE id=${u.id}`;
    if(!verifyPass(String(b.oldPassword||''),rows[0].pass))return res.status(401).json({error:'wrong'});
    if(String(b.newPassword||'').length<6)return res.status(400).json({error:'invalid'});
    await sql`UPDATE users SET pass=${hashPass(String(b.newPassword))} WHERE id=${u.id}`;
    return res.json({ok:true});}
  return res.status(400).json({error:'unknown action'});
 }catch(e){console.error(e);return res.status(500).json({error:'server'});}
}
