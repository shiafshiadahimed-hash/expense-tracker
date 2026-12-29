import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
export const sql = neon(process.env.DATABASE_URL);
const SECRET = process.env.SESSION_SECRET || process.env.DATABASE_URL || 'dev-secret';
export const CATS=[[1,'বাজার ও নিত্যপণ্য','Groceries & Market','expense','#10b981'],[2,'বাসা ভাড়া','House Rent','expense','#3b82f6'],[3,'বিদ্যুৎ, গ্যাস ও ওয়াইফাই','Utility Bills','expense','#f59e0b'],[4,'যাতায়াত ও রিকশা/বাস','Transport & Commute','expense','#06b6d4'],[5,'চিকিৎসা ও ওষুধ','Healthcare & Medicine','expense','#ef4444'],[6,'শিক্ষা ও টিউশন ফি','Education & Tuition','expense','#8b5cf6'],[7,'খাবার ও রেস্তোরাঁ','Dining & Snacks','expense','#f97316'],[8,'মোবাইল রিচার্জ ও ডেটা','Mobile Recharge','expense','#14b8a6'],[9,'কেনাকাটা ও পোশাক','Shopping & Clothing','expense','#ec4899'],[10,'পরিবার সাহায্য ও দান-খয়রাত','Family Support & Charity','expense','#a855f7'],[11,'ঋণ বা কিস্তি পরিশোধ','Loan & EMI Payment','expense','#64748b'],[12,'বিনোদন ও ঘোরাঘুরি','Entertainment & Trips','expense','#d946ef'],[13,'অন্যান্য জরুরি খরচ','Miscellaneous Expenses','expense','#6b7280'],[14,'মাসিক বেতন','Monthly Salary','income','#10b981'],[15,'ফ্রিল্যান্সিং ও রিমোট কাজ','Freelance & Remote','income','#38bdf8'],[16,'ব্যবসা ও বিক্রয় মুনাফা','Business & Trading','income','#a855f7'],[17,'টিউশনি সম্মানী','Private Tuition','income','#f59e0b'],[18,'সঞ্চয়পত্র ও বিনিয়োগ লভ্যাংশ','Investment & Sanchayapatra','income','#06b6d4'],[19,'বোনাস ও উৎসব উপহার','Bonus & Gifts','income','#ec4899'],[20,'অন্যান্য আয়','Other Income','income','#84cc16']];
export function hashPass(p){const salt=crypto.randomBytes(16).toString('hex');const h=crypto.scryptSync(p,salt,64).toString('hex');return `scrypt:${salt}:${h}`;}
export function verifyPass(p,stored){try{const[,salt,h]=stored.split(':');const calc=crypto.scryptSync(p,salt,64);return crypto.timingSafeEqual(calc,Buffer.from(h,'hex'));}catch{return false;}}
let ready;
export function ensureDB(){ if(!ready) ready=(async()=>{
  await sql`CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,pass TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'user',created_at TIMESTAMPTZ DEFAULT now())`;
  await sql`CREATE TABLE IF NOT EXISTS categories(id SERIAL PRIMARY KEY,bn TEXT NOT NULL,en TEXT NOT NULL,type TEXT NOT NULL,color TEXT NOT NULL)`;
  await sql`CREATE TABLE IF NOT EXISTS transactions(id SERIAL PRIMARY KEY,user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,type TEXT NOT NULL,amount NUMERIC NOT NULL,cat_id INT NOT NULL,date DATE NOT NULL,pay TEXT NOT NULL DEFAULT 'cash',note TEXT DEFAULT '')`;
  await sql`CREATE TABLE IF NOT EXISTS budgets(user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,month TEXT NOT NULL,amount NUMERIC NOT NULL,PRIMARY KEY(user_id,month))`;
  for(const [id,bn,en,type,color] of CATS) await sql`INSERT INTO categories(id,bn,en,type,color) VALUES(${id},${bn},${en},${type},${color}) ON CONFLICT(id) DO NOTHING`;
  await sql`SELECT setval('categories_id_seq',(SELECT COALESCE(MAX(id),1) FROM categories))`;
  const admin=await sql`SELECT id FROM users WHERE email='admin'`;
  if(!admin.length) await sql`INSERT INTO users(name,email,pass,role) VALUES('Admin','admin',${hashPass(process.env.ADMIN_PASSWORD||'change-me-admin')},'admin')`;
 })(); return ready; }
export function signCookie(res,user){const payload=Buffer.from(JSON.stringify({id:user.id,exp:Date.now()+30*864e5})).toString('base64url');
 const sig=crypto.createHmac('sha256',SECRET).update(payload).digest('base64url');
 res.setHeader('Set-Cookie',`et_session=${payload}.${sig}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30*86400}`);}
export function clearCookie(res){res.setHeader('Set-Cookie','et_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0');}
export async function currentUser(req){await ensureDB();
 const m=(req.headers.cookie||'').match(/et_session=([^;]+)/); if(!m)return null;
 const [payload,sig]=m[1].split('.'); if(!payload||!sig)return null;
 const expect=crypto.createHmac('sha256',SECRET).update(payload).digest('base64url');
 if(sig.length!==expect.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expect)))return null;
 let data; try{data=JSON.parse(Buffer.from(payload,'base64url').toString());}catch{return null;}
 if(!data.id||data.exp<Date.now())return null;
 const rows=await sql`SELECT id,name,email,role FROM users WHERE id=${data.id}`;
 return rows[0]||null;}
export const pub=u=>u&&({id:u.id,name:u.name,email:u.email,role:u.role});
export function body(req){return typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});}
