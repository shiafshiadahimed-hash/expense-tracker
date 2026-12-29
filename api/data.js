import {sql,currentUser,pub,body} from './_lib.js';
const PAY=['bkash','nagad','rocket','bank','cash','card','upay','other'];
export default async function handler(req,res){
 try{ const u=await currentUser(req); if(!u)return res.status(401).json({error:'unauthorized'});
  if(req.method==='GET'){
    const txs=await sql`SELECT id,user_id AS "userId",type,amount::float AS amount,cat_id AS "catId",to_char(date,'YYYY-MM-DD') AS date,pay,note FROM transactions WHERE user_id=${u.id} ORDER BY date DESC,id DESC`;
    const cats=await sql`SELECT id,bn,en,type,color FROM categories ORDER BY id`;
    const buds=await sql`SELECT month,amount::float AS amount FROM budgets WHERE user_id=${u.id}`;
    const budgets={}; budgets[u.id]={}; buds.forEach(x=>budgets[u.id][x.month]=x.amount);
    return res.json({user:pub(u),txs,cats,budgets});}
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  const b=body(req);
  if(b.action==='setBudget'){
    const month=String(b.month||''),amount=Number(b.amount);
    if(!/^\d{4}-\d{2}$/.test(month)||!(amount>0))return res.status(400).json({error:'invalid'});
    await sql`INSERT INTO budgets(user_id,month,amount) VALUES(${u.id},${month},${amount}) ON CONFLICT(user_id,month) DO UPDATE SET amount=${amount}`;
    return res.json({ok:true});}
  if(b.action==='deleteTx'){
    await sql`DELETE FROM transactions WHERE id=${Number(b.id)} AND user_id=${u.id}`;
    return res.json({ok:true});}
  if(b.action==='saveTx'){
    const d=b.tx||{}; const type=d.type==='income'?'income':'expense';
    const amount=Number(d.amount),catId=Number(d.catId),date=String(d.date||'');
    const pay=PAY.includes(d.pay)?d.pay:'cash',note=String(d.note||'').slice(0,500);
    if(!(amount>0)||!catId||!/^\d{4}-\d{2}-\d{2}$/.test(date))return res.status(400).json({error:'invalid'});
    const cat=await sql`SELECT id FROM categories WHERE id=${catId} AND type=${type}`;
    if(!cat.length)return res.status(400).json({error:'invalid category'});
    if(d.id){const r=await sql`UPDATE transactions SET type=${type},amount=${amount},cat_id=${catId},date=${date},pay=${pay},note=${note} WHERE id=${Number(d.id)} AND user_id=${u.id} RETURNING id`;
      if(!r.length)return res.status(404).json({error:'not found'});}
    else await sql`INSERT INTO transactions(user_id,type,amount,cat_id,date,pay,note) VALUES(${u.id},${type},${amount},${catId},${date},${pay},${note})`;
    return res.json({ok:true});}
  return res.status(400).json({error:'unknown action'});
 }catch(e){console.error(e);return res.status(500).json({error:'server'});}
}
