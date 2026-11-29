import ICAL from 'ical.js';
const id='c_d1434d27af3f80dc0e6636232f897baa128fbb3b1c6499eddfbcb48dd1bbc9dc@group.calendar.google.com';
export default async () => {
 try {
 const r=await fetch(`https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`,{signal:AbortSignal.timeout(8000)});
 if(!r.ok) throw Error('Calendar unavailable');
 const root=new ICAL.Component(ICAL.parse(await r.text()));
 const dates={}; const start='2027-02-01', end='2027-05-08';
 const key=t=>t.toString().slice(0,10);
 const components=root.getAllSubcomponents('vevent');
 const events=components.map(c=>new ICAL.Event(c));
 for(const ev of events){
 if(ev.isRecurrenceException()) continue;
 for(const ex of events) if(ex.isRecurrenceException()&&ex.uid===ev.uid) ev.relateException(ex);
 const add=(s,e,summary,component)=>{
 if(component?.getFirstPropertyValue('status')==='CANCELLED')return;
 const title=(summary||'').trim().toUpperCase();
 const status=title==='BOOKED'?'booked':title==='OPEN'?'open':'unavailable';
 let d=new Date(key(s)+'T12:00:00Z'); const last=key(e);
 if(!Number.isFinite(+d))return;
 do {const k=d.toISOString().slice(0,10);if(k>=start&&k<end){const rank={open:1,unavailable:2,booked:3};if(!dates[k]||rank[status]>rank[dates[k]])dates[k]=status;} d.setUTCDate(d.getUTCDate()+1);}while(d.toISOString().slice(0,10)<last&&d.toISOString().slice(0,10)<end);
 };
 if(ev.isRecurring()){const it=ev.iterator();let t;let n=0;while((t=it.next())&&key(t)<end){if(++n>20000)throw Error('Too many occurrences');const o=ev.getOccurrenceDetails(t);add(o.startDate,o.endDate,o.item.summary,o.item.component);}}
 else add(ev.startDate,ev.endDate,ev.summary,ev.component);
 }
 return Response.json({dates},{headers:{'Cache-Control':'public, max-age=60'}});
 }catch(e){return Response.json({error:'Availability temporarily unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}
};
