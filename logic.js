/* BrewLedger demo – calculation logic (no DOM). DEMONSTRATION DATA ONLY. */
'use strict';

const ING = [
  {id:'beans',name:'Coffee beans',cat:'Coffee',loc:'Dry store',unit:'g',min:2000,max:9000,daily:1500,lead:2,code:'6221031000012',stock:6000,cost:0.75},
  {id:'milk',name:'Full-cream milk',cat:'Dairy',loc:'Fridge 1',unit:'ml',min:10000,max:45000,daily:14000,lead:1,code:'6223001360015',stock:30000,cost:0.04},
  {id:'oat',name:'Oat milk',cat:'Dairy',loc:'Fridge 1',unit:'ml',min:3000,max:9000,daily:900,lead:3,code:'7394376616501',stock:3200,cost:0.11},
  {id:'caramel',name:'Caramel syrup',cat:'Syrups',loc:'Bar shelf',unit:'ml',min:750,max:3000,daily:350,lead:4,code:'3052911210014',stock:1000,cost:0.40},
  {id:'vanilla',name:'Vanilla syrup',cat:'Syrups',loc:'Bar shelf',unit:'ml',min:750,max:2000,daily:250,lead:4,code:'3052911220013',stock:2600,cost:0.38},
  {id:'choc',name:'Chocolate sauce',cat:'Sauces',loc:'Bar shelf',unit:'ml',min:600,max:2400,daily:300,lead:3,code:'6221007040011',stock:0,cost:0.30},
  {id:'cup12',name:'Cup 12 oz',cat:'Packaging',loc:'Back store',unit:'pc',min:200,max:1000,daily:55,lead:5,code:'6290000120127',stock:420,cost:1.5},
  {id:'cup16',name:'Cup 16 oz',cat:'Packaging',loc:'Back store',unit:'pc',min:200,max:800,daily:25,lead:5,code:'6290000160123',stock:200,cost:1.8},
  {id:'lid',name:'Lid (12/16 oz)',cat:'Packaging',loc:'Back store',unit:'pc',min:300,max:1500,daily:80,lead:5,code:'6290000990010',stock:600,cost:0.5},
  {id:'sugar',name:'Sugar sachets',cat:'Condiments',loc:'Dry store',unit:'g',min:2000,max:8000,daily:400,lead:2,code:'6221155010017',stock:5000,cost:0.03}
];
const PRODUCTS = [
  {id:'latteM',name:'Latte',size:'Medium',price:55,lines:[['beans',18],['milk',200],['cup12',1],['lid',1]]},
  {id:'latteL',name:'Latte',size:'Large',price:65,lines:[['beans',22],['milk',280],['cup16',1],['lid',1]]},
  {id:'caramelM',name:'Caramel Latte',size:'Medium',price:70,lines:[['beans',18],['milk',200],['caramel',20],['cup12',1],['lid',1]]},
  {id:'icedVanL',name:'Iced Vanilla Latte',size:'Large',price:75,lines:[['beans',22],['milk',250],['vanilla',25],['cup16',1],['lid',1]]},
  {id:'mochaM',name:'Mocha',size:'Medium',price:70,lines:[['beans',18],['milk',180],['choc',30],['cup12',1],['lid',1]]},
  {id:'espresso',name:'Espresso',size:'Double',price:35,lines:[['beans',18]]}
];
const OAT_PRICE = 10;
const OPEX = [['Rent',20000],['Salaries',36000],['Electricity & water',4500],['Internet',500]];
const OPEX_MONTH = OPEX.reduce((a,b)=>a+b[1],0);
const OPEX_DAY = OPEX_MONTH/31;
const PO = [
  {ing:'milk',qty:20000,uc:0.042,label:'20 L (20 cartons × 1 L) at EGP 42.00/L'},
  {ing:'beans',qty:5000,uc:0.80,label:'5 kg (5 bags × 1 kg) at EGP 800.00/kg'},
  {ing:'caramel',qty:4500,uc:0.44,label:'4.5 L (6 bottles × 750 ml) at EGP 330.00/bottle'}
];

const clone = o => JSON.parse(JSON.stringify(o));
const ing = id => ING.find(i => i.id === id);
const prod = id => PRODUCTS.find(p => p.id === id);
const money = n => (n < -0.004 ? '−' : '') + 'EGP ' + Math.abs(Math.round(n*100)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct = n => (Math.round(n*1000)/10).toFixed(1) + '%';
const pad = n => String(n).padStart(2,'0');
function qf(q,u){const a=Math.abs(q);let v=q,uu=u==='pc'?'pcs':u;if(u==='g'&&a>=1000){v=q/1000;uu='kg'}else if(u==='ml'&&a>=1000){v=q/1000;uu='L'}if(uu==='pcs'&&Math.abs(v)===1)uu='pc';return (Math.round(v*100)/100).toLocaleString('en-US')+' '+uu}
function unitCostLabel(id,c){const u=ing(id).unit;return u==='pc'?money(c)+'/pc':money(c*1000)+(u==='g'?'/kg':'/L')}
function nowTime(){const d=new Date();return {time:pad(d.getHours())+':'+pad(d.getMinutes()),hour:d.getHours()}}
const unitLabel = id => ing(id).unit==='pc'?'pcs':ing(id).unit;

function addStock(s,id,q,uc){const old=s.stock[id];const oc=s.cost[id];s.stock[id]=old+q;s.cost[id]=old>0?(old*oc+q*uc)/(old+q):uc}
function latest(s,pid){const v=s.recipes[pid];return v[v.length-1]}

function sell(s,cart,pay,time,hour,user){
  s.seq++;const o={no:'#'+(1000+s.seq),time,hour,pay,status:'Completed',lines:[],revenue:0,cogs:0,flags:[]};
  const total={};
  cart.forEach(c=>{const p=prod(c.pid);const v=latest(s,c.pid);const unit=p.price+(c.oat?OAT_PRICE:0);let cogs=0;const cons=[];
    v.lines.forEach(([id,q])=>{const use=(c.oat&&id==='milk')?'oat':id;const qty=q*c.count;const uc=s.cost[use];cogs+=qty*uc;cons.push({id:use,qty,uc});total[use]=(total[use]||0)+qty;});
    o.lines.push({label:c.count+'× '+p.name+' '+p.size+(c.oat?' (oat)':'')+' · v'+v.v,name:p.name+' '+p.size,count:c.count,revenue:unit*c.count,cogs,cons});
    o.revenue+=unit*c.count;o.cogs+=cogs;});
  Object.keys(total).forEach(id=>{const q=total[id];s.stock[id]-=q;if(s.stock[id]<0){o.flags.push(ing(id).name);s.negatives[id]=true}
    s.moves.unshift({time,type:'Sale',id,qty:-q,val:-q*s.cost[id],src:'POS order '+o.no+' · '+user});});
  s.pays[pay]+=o.revenue;s.orders.unshift(o);
  if(s.moves.length>300)s.moves.length=300;
  return o;
}

function seed(){
  const s={stock:{},cost:{},recipes:{},orders:[],moves:[],waste:[],invoices:[],negatives:{},seq:0,pays:{Cash:0,Card:0,Wallet:0},refunds:0,wasteCost:0,countDiff:0,purchases:0,paidOut:0,poReceived:false};
  ING.forEach(i=>{s.stock[i.id]=i.stock;s.cost[i.id]=i.cost;s.moves.unshift({time:'07:00',type:'Opening balance',id:i.id,qty:i.stock,val:i.stock*i.cost,src:'Day opening · system'})});
  PRODUCTS.forEach(p=>{s.recipes[p.id]=[{v:1,date:'1 Dec 2026',by:'Owner',lines:p.lines}]});
  const cycle=['latteM','latteM','espresso','caramelM','latteL','icedVanL','latteM','caramelM','espresso','latteL'];
  const perHour=[3,5,4,3,4,6,5,3,3,4,5,4,2];const payCycle=['Cash','Card','Card','Wallet','Cash'];let n=0;
  perHour.forEach((cnt,hi)=>{for(let k=0;k<cnt;k++){const h=8+hi;const m=Math.floor((k+1)*60/(cnt+1));const pid=cycle[n%cycle.length];
    const cart=[{pid,count:1+(n%3===0?1:0),oat:n%7===3&&pid!=='espresso'}];if(n%6===1)cart.push({pid:'espresso',count:1,oat:false});
    sell(s,cart,payCycle[n%5],pad(h)+':'+pad(m),h,'Sara (barista)');n++;}});
  const w=400;s.stock.milk-=w;s.wasteCost+=w*s.cost.milk;s.waste.unshift({time:'09:40',id:'milk',qty:w,val:w*s.cost.milk,reason:'Spilled'});
  s.moves.unshift({time:'09:40',type:'Waste · Spilled',id:'milk',qty:-w,val:-w*s.cost.milk,src:'Waste record · Sara (barista)'});
  return s;
}

/* Reorder rule: order only when stock is below the reorder point (enough for the
   supplier's delivery time + 2 days of safety, or the minimum). Order up to a
   target of delivery time + 7 days of usage, never above the item's maximum. */
function reorderQty(d,id){const i=ing(id);const q=d.stock[id];
  const point=Math.max(i.min,i.daily*(i.lead+2));if(q>=point)return 0;
  const target=Math.min(i.max,Math.max(i.min,i.daily*(i.lead+7)));return Math.max(0,Math.ceil(target-q));}

function stockStatus(d,id){const i=ing(id);const q=d.stock[id];
  if(q<=0)return{key:'out',label:'Out of stock'};if(q<i.min)return{key:'low',label:'Running low'};
  if(q>i.max)return{key:'extra',label:'Extra stock'};return{key:'ok',label:'Sufficient'}}

function finance(d){
  const done=d.orders.filter(o=>o.status==='Completed');
  const gross=d.orders.reduce((a,o)=>a+o.revenue,0),net=gross-d.refunds,cogs=done.reduce((a,o)=>a+o.cogs,0);
  const gp=net-cogs,countLoss=-d.countDiff,np=gp-d.wasteCost-countLoss-OPEX_DAY;
  const invVal=ING.reduce((a,i)=>a+Math.max(0,d.stock[i.id])*d.cost[i.id],0);
  return {done,gross,net,cogs,gp,countLoss,np,invVal};
}

/* Everything the screens show, derived from the state. */
function compute(S){
  const d=S.d,owner=S.role==='Owner';
  const f=finance(d);
  const agg={};f.done.forEach(o=>o.lines.forEach(l=>{const a=agg[l.name]||(agg[l.name]={name:l.name,qty:0,rev:0,cogs:0});a.qty+=l.count;a.rev+=l.revenue;a.cogs+=l.cogs;}));
  const prods=Object.values(agg).sort((a,b)=>b.qty-a.qty);
  const best=prods[0],mostProfit=prods.slice().sort((a,b)=>(b.rev-b.cogs)-(a.rev-a.cogs))[0];
  const used={};f.done.forEach(o=>o.lines.forEach(l=>l.cons.forEach(c=>{used[c.id]=(used[c.id]||0)+c.qty*c.uc})));
  const topIng=Object.keys(used).sort((a,b)=>used[b]-used[a])[0];

  const kpis=[
    {label:'Net revenue',value:money(f.net),how:'Gross sales '+money(f.gross)+' − refunds '+money(d.refunds)},
    {label:'Ingredient cost (COGS)',value:money(f.cogs),how:'Frozen recipe cost of '+f.done.length+' completed orders'},
    {label:'Gross profit',value:money(f.gp),how:'Net revenue − COGS · '+(f.net?pct(f.gp/f.net):'0%'),tone:'good'},
    {label:'Waste and stock loss',value:money(d.wasteCost+f.countLoss),how:'Recorded waste + unexplained count differences',tone:'warn'},
    {label:'Operating expenses (today)',value:money(OPEX_DAY),how:'Monthly '+money(OPEX_MONTH)+' ÷ 31 days'},
    {label:'Estimated net profit',value:money(f.np),how:'Gross profit − waste − stock loss − expenses',tone:f.np>=0?'good':'bad'},
    {label:'Inventory value',value:money(f.invVal),how:'Σ stock × average cost (an asset, not an expense)'},
    {label:'Best seller',value:best?best.name:'—',how:(best?best.qty+' sold':'')+(mostProfit?' · most profit: '+mostProfit.name:'')+(topIng?' · most used: '+ing(topIng).name:'')}];

  const hrs=[];for(let h=8;h<=20;h++){const r=f.done.filter(o=>o.hour===h).reduce((a,o)=>a+o.revenue,0);hrs.push({h,r})}
  const maxH=Math.max(1,...hrs.map(x=>x.r));
  const hours=hrs.map(x=>({label:String(x.h),value:x.r?String(Math.round(x.r)):'',pct:Math.max(1,Math.round(x.r/maxH*100)),tip:x.h+':00 · '+money(x.r)}));

  const alerts=[];
  ING.forEach(i=>{const st=stockStatus(d,i.id);const days=d.stock[i.id]/i.daily;
    if(d.negatives[i.id]&&d.stock[i.id]<0)alerts.push({tone:'bad',title:'Negative stock · '+i.name,text:'Sold '+qf(-d.stock[i.id],i.unit)+' more than recorded stock. Check the last delivery or count.'});
    else if(st.key==='out')alerts.push({tone:'bad',title:'Out of stock · '+i.name,text:'Reorder now. Products that use it will be flagged when sold.'});
    else if(st.key==='low')alerts.push({tone:'warn',title:'Running low · '+i.name,text:qf(d.stock[i.id],i.unit)+' left, about '+days.toFixed(1)+' days at the usual rate.'});
    else if(st.key==='extra')alerts.push({tone:'info',title:'Extra stock · '+i.name,text:qf(d.stock[i.id]-i.max,i.unit)+' above the maximum. Hold purchases.'});
    else if(reorderQty(d,i.id)>0)alerts.push({tone:'warn',title:'Order soon · '+i.name,text:'Runs out in '+days.toFixed(1)+' days, and the supplier needs '+i.lead+' days.'});});
  prods.forEach(p=>{const m=p.rev?(p.rev-p.cogs)/p.rev:0;if(m<0.55)alerts.push({tone:'warn',title:'Low margin · '+p.name,text:'Margin '+pct(m)+'. Review the price or the recipe.'})});

  const menu=PRODUCTS.map(p=>({pid:p.id,name:p.name,size:p.size,ver:'v'+latest(d,p.id).v,price:money(p.price+(S.oat&&p.id!=='espresso'?OAT_PRICE:0))}));
  const cartLines=S.cart.map((c,ix)=>{const p=prod(c.pid);return{ix,count:c.count,name:p.name+' '+p.size+(c.oat?' · oat milk':''),total:money((p.price+(c.oat?OAT_PRICE:0))*c.count)}});
  const cartTotal=S.cart.reduce((a,c)=>a+(prod(c.pid).price+(c.oat?OAT_PRICE:0))*c.count,0);

  const invRows=ING.map(i=>{const st=stockStatus(d,i.id);const q=d.stock[i.id];const days=q/i.daily;const ro=reorderQty(d,i.id);
    return{status:st,name:i.name,cat:i.cat,loc:i.loc,stock:qf(q,i.unit),min:qf(i.min,i.unit),cost:unitCostLabel(i.id,d.cost[i.id]),value:money(Math.max(0,q)*d.cost[i.id]),days:q<=0?'Now':days.toFixed(1)+' days',reorder:ro?qf(ro,i.unit):'—',level:Math.max(0,Math.min(1,q/i.max)),minLevel:i.min/i.max}})
    .filter(r=>(S.filter==='all'||r.status.key===S.filter)&&r.name.toLowerCase().includes(S.q.trim().toLowerCase()));
  const moves=d.moves.slice(0,14).map(m=>({time:m.time,type:m.type,item:ing(m.id).name,qty:(m.qty>0?'+':'')+qf(m.qty,ing(m.id).unit),neg:m.qty<0,cost:money(m.val),src:m.src}));

  const rp=prod(S.recPid),rv=latest(d,S.recPid);
  const draft=(S.draft&&S.draft.pid===S.recPid)?S.draft.qtys:rv.lines.map(l=>String(l[1]));
  const changed=draft.some((q,ix)=>Number(q)!==rv.lines[ix][1]);
  const validDraft=draft.every(q=>q!==''&&Number(q)>=0&&isFinite(Number(q)));
  let rc=0;const recLines=rv.lines.map(([id],ix)=>{const q=Number(draft[ix])||0;const c=q*d.cost[id];rc+=c;
    return{ix,name:ing(id).name,unit:unitLabel(id),qty:draft[ix],uc:unitCostLabel(id,d.cost[id]),cost:money(c)}});
  const rec={pid:S.recPid,name:rp.name+' '+rp.size,ver:'v'+rv.v,approved:'Approved by '+rv.by+' · '+rv.date,lines:recLines,cost:money(rc),price:money(rp.price),profit:money(rp.price-rc),margin:pct((rp.price-rc)/rp.price),
    canSave:owner&&changed&&validDraft,
    list:PRODUCTS.map(p=>({pid:p.id,name:p.name,size:p.size,ver:'v'+latest(d,p.id).v})),
    versions:d.recipes[S.recPid].slice().reverse().map(v=>({label:'v'+v.v+(v===rv?' (current)':''),meta:'approved by '+v.by+' · '+v.date,lines:v.lines.map(([id,q])=>qf(q,ing(id).unit)+' '+ing(id).name.toLowerCase()).join(' · ')}))};

  const code=S.scan.trim();const scanMatch=ING.find(i=>i.code===code);
  const scan={codes:ING.slice(0,4).map(i=>i.code),ok:!!scanMatch,
    text:!code?'Waiting for a scan…':scanMatch?'Matched: '+scanMatch.name+' · in stock '+qf(d.stock[scanMatch.id],scanMatch.unit)+' · '+scanMatch.loc:'No item has this barcode. The owner can assign it to an item.'};
  const po={lines:PO.map(l=>({name:ing(l.ing).name,label:l.label,uc:unitCostLabel(l.ing,l.uc),total:money(l.qty*l.uc)})),total:money(PO.reduce((a,l)=>a+l.qty*l.uc,0)),open:!d.poReceived,status:d.poReceived?'Received in full':'Approved · awaiting delivery'};
  const invoices=d.invoices.map((v,ix)=>({ix,no:v.no,supplier:v.supplier,total:money(v.total),paid:v.paid}));

  const pl=[
    {label:'Gross sales',how:d.orders.length+' POS orders',value:money(f.gross)},
    {label:'− Refunds',how:'Refunded orders',value:money(-d.refunds)},
    {label:'Net revenue',how:'Gross sales − refunds',value:money(f.net),strong:true},
    {label:'− Cost of goods sold',how:'Σ ingredient cost frozen on each completed order',value:money(-f.cogs)},
    {label:'Gross profit',how:f.net?pct(f.gp/f.net)+' of net revenue':'',value:money(f.gp),strong:true},
    {label:'− Waste',how:d.waste.length+' waste records + refunds of drinks already made',value:money(-d.wasteCost)},
    {label:'− Unexplained stock difference',how:'From physical counts vs expected stock',value:money(-f.countLoss)},
    {label:'− Operating expenses',how:OPEX.map(x=>x[0]).join(', ')+' ('+money(OPEX_MONTH)+'/month ÷ 31)',value:money(-OPEX_DAY)},
    {label:'Net profit (estimated)',how:f.net?'Net margin '+pct(f.np/f.net):'',value:money(f.np),strong:true,tone:f.np>=0?'good':'bad'}];
  const cash=[
    {label:'Cash in (customer payments)',how:Object.keys(d.pays).map(k=>k+' '+money(d.pays[k])).join(' · '),value:money(f.net)},
    {label:'Cash out (supplier payments)',how:'Invoices marked paid',value:money(-d.paidOut)},
    {label:'Net cash today',how:'Cash in − cash out (not the same as profit)',value:money(f.net-d.paidOut),strong:true},
    {label:'Purchases received',how:'Added to inventory value, NOT an expense',value:money(d.purchases)},
    {label:'Unpaid supplier invoices',how:'Accounts payable',value:money(d.invoices.filter(i=>!i.paid).reduce((a,i)=>a+i.total,0))},
    {label:'Closing inventory value',how:'Σ stock × average cost',value:money(f.invVal),strong:true}];
  const orders=d.orders.slice(0,25).map(o=>({no:o.no,time:o.time,items:o.lines.map(l=>l.label).join(', '),rev:money(o.revenue),cogs:money(o.cogs),pay:o.pay,
    status:o.status+(o.flags.length?' · stock flag':''),tone:o.status==='Completed'?(o.flags.length?'warn':'good'):'muted',canRefund:o.status==='Completed'&&owner}));

  // Smart insights: plain-language conclusions drawn from the numbers above.
  const insights=[];
  const urgent=ING.map(i=>({i,days:d.stock[i.id]/i.daily,ro:reorderQty(d,i.id)})).filter(x=>x.ro>0).sort((a,b)=>a.days-b.days);
  if(urgent.length){const u=urgent[0];
    insights.push({icon:'cart',tone:'warn',title:'Reorder '+u.i.name.toLowerCase()+' today',text:(d.stock[u.i.id]<=0?'It is already out.':'About '+u.days.toFixed(1)+' days left and delivery takes '+u.i.lead+' days.')+' Suggested order: '+qf(u.ro,u.i.unit)+'.'+(urgent.length>1?' '+(urgent.length-1)+' more item'+(urgent.length>2?'s':'')+' also need ordering.':'')});}
  const peak=hrs.slice().sort((a,b)=>b.r-a.r)[0];
  if(peak&&peak.r)insights.push({icon:'clock',tone:'info',title:'Busiest hour: '+peak.h+':00',text:money(peak.r)+' in sales ('+pct(peak.r/Math.max(1,f.net))+' of the day). Plan staff and prep before it.'});
  const low=prods.filter(p=>p.rev).map(p=>({p,m:(p.rev-p.cogs)/p.rev})).sort((a,b)=>a.m-b.m)[0];
  if(low)insights.push({icon:'percent',tone:low.m<0.55?'warn':'good',title:'Lowest margin: '+low.p.name,text:'Keeps '+pct(low.m)+' of its price as gross profit. '+(low.m<0.55?'A small price rise or recipe review would help.':'Healthy for now.')});
  if(f.np!==0)insights.push({icon:'trend',tone:f.np>=0?'good':'bad',title:f.np>=0?'Today is profitable':'Today is running at a loss',text:'After ingredient cost, waste and the daily share of '+money(OPEX_MONTH)+' monthly expenses: '+money(f.np)+'.'});

  return {owner,insights,kpis,hours,alerts:alerts.slice(0,8),alertCount:alerts.length,topProducts:prods.map(p=>({name:p.name,qty:p.qty,rev:money(p.rev),cogs:money(p.cogs),gp:money(p.rev-p.cogs),margin:p.rev?pct((p.rev-p.cogs)/p.rev):'—'})),
    menu,cartLines,cartTotal:money(cartTotal),invRows,moves,wUnit:unitLabel(S.wIng),cUnit:unitLabel(S.cIng),cExpected:qf(d.stock[S.cIng],ing(S.cIng).unit),
    rec,scan,po,invoices,pl,cash,orders,
    /* Raw numbers for the charts (the screens only draw them). */
    viz:{net:f.net,cogs:f.cogs,gp:f.gp,np:f.np,waste:d.wasteCost+Math.max(0,f.countLoss),opex:OPEX_DAY,invVal:f.invVal,
      orders:f.done.length,avgTicket:f.done.length?f.net/f.done.length:0,margin:f.net?f.gp/f.net:0,
      hours:hrs.map(x=>({h:x.h,r:x.r})),peak:hrs.reduce((a,x)=>x.r>a.r?x:a,hrs[0]),
      status:ING.reduce((a,i)=>{a[stockStatus(d,i.id).key]++;return a},{ok:0,low:0,out:0,extra:0}),
      margins:prods.map(p=>p.rev?(p.rev-p.cogs)/p.rev:0),
      levels:ING.map(i=>Math.max(0,Math.min(1,d.stock[i.id]/i.max)))}};
}

/* Actions: each changes a copy of the data and returns the message to show. */
const Actions = {
  checkout(d,S,user){const t=nowTime();const o=sell(d,S.cart,S.pay,t.time,t.hour,user);const used={};o.lines.forEach(l=>l.cons.forEach(c=>{used[c.id]=(used[c.id]||0)+c.qty}));
    return 'Order '+o.no+' completed · '+money(o.revenue)+' ('+S.pay+'). Ingredient cost frozen: '+money(o.cogs)+'.\nDeducted: '+Object.keys(used).map(id=>qf(used[id],ing(id).unit)+' '+ing(id).name.toLowerCase()).join(', ')+'.'+(o.flags.length?'\n⚠ Not enough stock recorded for: '+o.flags.join(', ')+'. The sale went through and was flagged for the owner (stock never goes negative silently).':'')},
  addWaste(d,S,user){const q=parseFloat(S.wQty);if(!(q>0))return null;const i=ing(S.wIng);const t=nowTime();const v=q*d.cost[i.id];
    d.stock[i.id]-=q;d.wasteCost+=v;d.waste.unshift({time:t.time,id:i.id,qty:q,val:v,reason:S.wReason});d.moves.unshift({time:t.time,type:'Waste · '+S.wReason,id:i.id,qty:-q,val:-v,src:'Waste record · '+user});
    return 'Waste recorded: '+qf(q,i.unit)+' '+i.name.toLowerCase()+' ('+S.wReason.toLowerCase()+'), value '+money(v)+'. Stock reduced; the cost shows separately as waste in reports.'},
  addCount(d,S,user){if(S.cQty===''||!(parseFloat(S.cQty)>=0))return null;const q=parseFloat(S.cQty);const i=ing(S.cIng);const t=nowTime();
    const diff=q-d.stock[i.id];const v=diff*d.cost[i.id];d.stock[i.id]=q;d.countDiff+=v;delete d.negatives[i.id];
    if(diff!==0)d.moves.unshift({time:t.time,type:'Count correction',id:i.id,qty:diff,val:v,src:'Stock count · '+user});
    return diff===0?'Count matches the system exactly.':'Count posted for '+i.name+': '+(diff<0?'missing ':'extra ')+qf(Math.abs(diff),i.unit)+' worth '+money(Math.abs(v))+'. '+(diff<0?'Sales and recorded waste do not explain this, so it is shown in reports for the owner to investigate.':'Stock was higher than expected.')},
  saveVersion(d,S){const rv=latest(d,S.recPid);const p=prod(S.recPid);const draft=S.draft.qtys;const vs=d.recipes[S.recPid];
    vs.push({v:vs.length+1,date:'today '+nowTime().time,by:'Owner',lines:rv.lines.map(([id],ix)=>[id,Number(draft[ix])||0])});
    return p.name+' '+p.size+' v'+vs.length+' approved. New sales use it from now on; orders already sold keep v'+(vs.length-1)+' and their original costs (see Reports).'},
  receive(d,S,user){if(d.poReceived)return null;const t=nowTime();let tot=0;
    PO.forEach(l=>{addStock(d,l.ing,l.qty,l.uc);tot+=l.qty*l.uc;d.moves.unshift({time:t.time,type:'Purchase receipt',id:l.ing,qty:l.qty,val:l.qty*l.uc,src:'PO-0007 · Nile Fresh · '+user})});
    d.purchases+=tot;d.poReceived=true;d.invoices.push({no:'INV-58213',supplier:'Nile Fresh Supplies',total:tot,paid:false});
    return 'Delivery received: stock and average costs updated. Caramel syrup now costs more (EGP 440/L vs 400/L), so the Caramel Latte’s estimated cost rose for future sales; past orders are unchanged. Invoice INV-58213 for '+money(tot)+' is now unpaid.'},
  payInvoice(d,S,user,ix){const v=d.invoices[ix];if(!v||v.paid)return null;v.paid=true;d.paidOut+=v.total;
    return 'Invoice '+v.no+' paid. Cash out increased; profit is unchanged, because the purchase was never counted as an expense.'},
  refund(d,S,user,no,made){const o=d.orders.find(x=>x.no===no);if(!o||o.status!=='Completed')return null;const t=nowTime();
    o.status=made?'Refunded · cost to waste':'Refunded · returned to stock';d.refunds+=o.revenue;d.pays[o.pay]-=o.revenue;
    if(made){d.wasteCost+=o.cogs;return 'Order '+no+' refunded ('+money(o.revenue)+'). The drink was already made, so its frozen cost '+money(o.cogs)+' moved from COGS to waste.'}
    o.lines.forEach(l=>l.cons.forEach(c=>{addStock(d,c.id,c.qty,c.uc);d.moves.unshift({time:t.time,type:'Refund return',id:c.id,qty:c.qty,val:c.qty*c.uc,src:'Refund of '+no+' · '+user})}));
    return 'Order '+no+' refunded ('+money(o.revenue)+'). Not made, so its ingredients went back to stock at their original cost.'}
};

if (typeof module !== 'undefined') module.exports = {ING,PRODUCTS,seed,compute,Actions,clone,latest,finance};
