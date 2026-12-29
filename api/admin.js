import {sql,currentUser,body} from './_lib.js';
export default async function handler(req,res){
 try{ const u=await currentUser(req);
  if(!u||u.role!=='admin')return res.status(403).json({error:'forbidden'});
  if(req.method==='GET'){
    const users=await sql`SELECT u.id,u.name,u.email,u.role,u.created_at,COUNT(t.id)::int AS entries,COALESCE(SUM(t.amount) FILTER (WHERE t.type='income'),0)::float AS income,COALESCE(SUM(t.amount) FILTER (WHERE t.type='expense'),0)::float AS expense FROM users u LEFT JOIN transactions t ON t.user_id=u.id GROUP BY u.id ORDER BY u.id`;
    const cats=await sql`SELECT id,bn,en,type,color FROM categories ORDER BY id`;
    const tot=await sql`SELECT COUNT(*)::int AS n FROM transactions`;
    return res.json({users,cats,totalTxs:tot[0].n});}
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  const b=body(req);
  if(b.action==='deleteUser'){
    await sql`DELETE FROM users WHERE id=${Number(b.id)} AND role<>'admin'`;return res.json({ok:true});}
  if(b.action==='deleteCat'){
    const used=await sql`SELECT id FROM transactions WHERE cat_id=${Number(b.id)} LIMIT 1`;
    if(used.length)return res.status(409).json({error:'in use'});
    await sql`DELETE FROM categories WHERE id=${Number(b.id)}`;return res.json({ok:true});}
  if(b.action==='addCat'){
    const bn=String(b.bn||'').trim(),en=String(b.en||'').trim(),type=b.type==='income'?'income':'expense';
    const color=/^#[0-9a-fA-F]{6}$/.test(b.color||'')?b.color:'#06b6d4';
    if(!bn||!en)return res.status(400).json({error:'invalid'});
    await sql`INSERT INTO categories(bn,en,type,color) VALUES(${bn},${en},${type},${color})`;
    return res.json({ok:true});}
  return res.status(400).json({error:'unknown action'});
 }catch(e){console.error(e);return res.status(500).json({error:'server'});}
}
