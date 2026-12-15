import assert from 'node:assert/strict';
import { calculateDenda, enrichOrder } from '../src/utils/orderCalculations.js';

const finish = new Date('2026-01-01T00:00:00Z');
const day = 86400000;
const order = { status: 'Selesai', total_harga: 50000, tgl_selesai: finish };
const at = n => new Date(+finish + n * day);
for (const [days, fine] of [[7,0],[7.99,0],[8,2000],[10,6000],[100,25000]]) {
  assert.equal(calculateDenda(order, undefined, at(days)).denda, fine);
}
assert.equal(calculateDenda({...order,status:'Diambil',tgl_diambil:at(10)},undefined,at(100)).denda,6000);
assert.equal(calculateDenda({...order,status:'Dibatalkan'},undefined,at(100)).denda,0);
assert.equal(calculateDenda(order,{batas_pengambilan_hari:2,denda_per_hari:3000,maks_denda_persen:10},at(10)).denda,5000);
assert.equal(enrichOrder({...order,tgl_selesai:new Date(Date.now()-10*day),pembayarans:[{jumlah_bayar:50000}]}).status_pembayaran,'Sebagian');
console.log('PASS: denda, batas, pengambilan, status pembayaran');

// Integration tests require an explicitly selected local/test database with seed accounts.
if (process.argv.includes('--integration')) {
  const { default: app } = await import('../src/app.js');
  const { prisma } = await import('../src/lib/prisma.js');
  const server = app.listen(0,'127.0.0.1');
  await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const ids = [];
  async function req(path, token, method='GET', body) {
    const res = await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:res.status,body:await res.json()};
  }
  async function login(email,password) {
    const r=await req('/auth/login',null,'POST',{email,password}); assert.equal(r.status,200,JSON.stringify(r.body)); return r.body.token;
  }
  try {
    const customer=await login('nabila@mail.com','pelanggan123');
    const employee=await login('rizki@buihlaundry.id','karyawan123');
    const other=await login('fajar@mail.com','pelanggan123');
    const services=await req('/layanan');
    const service=services.body.data.find(x=>x.tipe_layanan==='Kiloan' && Number(x.harga_satuan)>0);
    assert.ok(service);
    async function create(){const r=await req('/orders',customer,'POST',{items:[{id_layanan:service.id_layanan,jumlah:3}],metode_pengantaran:'Antar di Tempat'});assert.equal(r.status,201,JSON.stringify(r.body));ids.push(r.body.data.id_order);return r.body.data;}
    const o=await create(); const path=`/orders/${o.id_order}`;
    const action=(name,body)=>req(`${path}/${name}`,employee,'PATCH',body);
    const snapshot=async()=>{const r=await req(path,employee);assert.equal(r.status,200);return r.body.data;};
    const unchanged=async(before)=>{const after=await snapshot();assert.equal(after.status,before.status);assert.equal(after.log_statuses.length,before.log_statuses.length);assert.equal(after.pembayarans.length,before.pembayarans.length);};
    assert.equal((await req(path,other)).status,403);
    assert.equal((await req(path+'/proses',customer,'PATCH')).status,403);
    let before=await snapshot(); assert.equal((await action('proses')).status,400); await unchanged(before);
    const detail=before.detail_orders[0];
    const weigh=await req(path,employee,'PUT',{details:[{id_detail:detail.id_detail,berat_aktual:3.45}]});assert.equal(weigh.status,200,JSON.stringify(weigh.body));assert.equal(weigh.body.data.detail_orders[0].berat_aktual,3.45);
    before=await snapshot(); assert.equal((await action('proses')).status,200); assert.equal((await snapshot()).log_statuses.length,before.log_statuses.length+1);
    before=await snapshot(); assert.equal((await action('proses')).status,409); await unchanged(before);
    assert.equal((await action('ambil')).status,400); await unchanged(before);
    assert.equal((await action('selesai')).status,200); assert.equal((await snapshot()).log_statuses.length,before.log_statuses.length+1);
    before=await snapshot(); assert.equal((await action('ambil',{jumlah_bayar:before.sisa_pembayaran+1,metode:'Tunai'})).status,400); await unchanged(before);
    assert.equal((await action('ambil')).status,400); await unchanged(before);
    assert.equal((await action('ambil',{jumlah_bayar:before.sisa_pembayaran/2,metode:'Tunai'})).status,400); await unchanged(before);
    const picked=await action('ambil',{jumlah_bayar:before.sisa_pembayaran,metode:'Tunai'});
    assert.equal(picked.status,200,JSON.stringify(picked.body));
    const afterPickup=await snapshot();
    assert.equal(afterPickup.status,'Diambil');
    assert.equal(afterPickup.sisa_pembayaran,0);
    assert.equal(afterPickup.log_statuses.length,before.log_statuses.length+1);
    assert.equal(afterPickup.pembayarans.length,before.pembayarans.length+1);
    const cancelled=await create(); assert.equal((await req(`/orders/${cancelled.id_order}/batal`,employee,'PATCH')).status,200);
    const history=await req('/orders?status=riwayat&period=7d&limit=1&page=1',customer);assert.equal(history.status,200);assert.ok(history.body.data.every(x=>['Diambil','Dibatalkan'].includes(x.status)));assert.equal(history.body.data.length,1);
    for(const id of ids){const r=await req(`/orders?status=riwayat&search=${encodeURIComponent((await prisma.order.findUnique({where:{id_order:id}})).kode_order)}`,customer);assert.equal(r.body.pagination.total,1);}
    console.log('PASS: status, rollback, akses, berat aktual, riwayat');
  } finally {
    try { if(ids.length) await prisma.order.deleteMany({where:{id_order:{in:ids}}}); }
    finally { await new Promise(resolve=>server.close(resolve)); await prisma.$disconnect(); }
  }
}
