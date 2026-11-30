// Course Feedback Analytics Portal - all logic (localStorage only). Beginner-friendly, no frameworks.
const $ = s => document.querySelector(s);
const DB = { get:(k,d)=>JSON.parse(localStorage.getItem(k)) ?? d, set:(k,v)=>localStorage.setItem(k,JSON.stringify(v)) };
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,5);

// ---------- Seed demo data (runs once) ----------
function seed(){
  if(DB.get('seeded')) return;
    DB.set('users',[
  {id:'u1',name:'Admin',email:'admin@college.edu',password:'admin123',role:'admin'},
  {id:'u2',name:'Vishal Khanna',email:'vishalkhanna@college.edu',password:'inst123',role:'instructor'},
  {id:'u3',name:'Bhim Shankaram',email:'bhimshankaram@college.edu',password:'inst123',role:'instructor'},
  {id:'u4',name:'Chirag Sharma',email:'chiragsharma@college.edu',password:'inst123',role:'instructor'},
  {id:'u5',name:'Baljit Singh Saini',email:'baljitsinghsaini@college.edu',password:'inst123',role:'instructor'},
  {id:'u6',name:'Demo Student',email:'student@college.edu',password:'stud123',role:'student'}
]);
DB.set('courses',[
  {id:'c1',code:'INT 108',name:'PYTHON PROGRAMMING',instructorId:'u2'},
  {id:'c2',code:'INT 335',name:'DESIGN THINKING',instructorId:'u3'},
  {id:'c3',code:'CSE 326',name:'INTERNET PROGRAMMING',instructorId:'u4'},
  {id:'c4',code:'CSE 111',name:'ORIENTATION TO COMPUTING',instructorId:'u5'}
]);

  DB.set('questions',[
    {id:'q1',text:'How would you rate the overall course?'},
    {id:'q2',text:'How clearly does the instructor explain concepts?'},
    {id:'q3',text:'How useful is the course content?'},
    {id:'q4',text:'How well is the course structured?'},
    {id:'q5',text:'How interactive are the teaching sessions?'},
    {id:'q6',text:'How satisfied are you with the overall learning experience?'}]);
  let s=7; const rnd=()=>(s=(s*9301+49297)%233280)/233280;
  const bias={c1:4.2,c2:3.8,c3:4.5,c4:3.2}, words=['Great explanations.','Needs more practice problems.','Pace is a bit fast.','Very helpful labs.','Loved the examples.','Slides could be clearer.','Please add more doubt sessions.'];
  const fb=[];
  for(let i=0;i<36;i++){
    const c='c'+(1+i%4), r={};
    ['q1','q2','q3','q4','q5','q6'].forEach(q=>r[q]=Math.max(1,Math.min(5,Math.round(bias[c]+(rnd()-.5)*2.4))));
    fb.push({id:uid()+i,courseId:c,studentId:null,anonymous:true,ratings:r,comment:words[Math.floor(rnd()*words.length)],suggestion:i%3?'':'More real-life projects.',date:new Date(Date.now()-i*864e5).toISOString()});
  }
  DB.set('feedback',fb); DB.set('submissions',[]); DB.set('seeded',true);
}
seed();

// ---------- Auth ----------
const me = () => DB.get('session',null);
const logout = () => { localStorage.removeItem('session'); location.href='login.html'; };
const ACCESS = {dashboard:['student','instructor','admin'],feedback:['student'],analytics:['admin'],compare:['admin'],courses:['admin'],users:['admin'],questions:['admin']};
const NAV = {student:['dashboard','feedback'],instructor:['dashboard'],admin:['dashboard','analytics','compare','courses','users','questions']};
const TITLE = {dashboard:'Dashboard',feedback:'Give Feedback',analytics:'Analytics',compare:'Course Comparison',courses:'Manage Courses',users:'Manage Users',questions:'Feedback Questions'};

function shell(page){
  const u = me();
  if(!u || !ACCESS[page].includes(u.role)){ location.href='login.html'; return null; }   // front-end check only, not real security
  document.body.innerHTML = `<div class="layout"><nav class="side"><div class="brand">Feedback<span>Portal</span></div>
    ${NAV[u.role].map(p=>`<a href="${p==='compare'?'course-comparison':p==='dashboard'?u.role+'-dashboard':p}.html" class="${p===page?'on':''}">${TITLE[p]}</a>`).join('')}
    <div class="who">${esc(u.name)} (${u.role})</div><a href="#" id="lo">Logout</a></nav>
    <main class="main"><div class="top"><h2>${TITLE[page]}</h2></div><div id="view"></div></main></div>`;
  $('#lo').onclick = e => { e.preventDefault(); logout(); };
  return $('#view');
}

// ---------- Analytics helpers ----------
const avg = (list,q) => { const v=list.map(f=>f.ratings[q]).filter(Boolean); return v.length? v.reduce((a,b)=>a+b,0)/v.length : 0; };
const fmt = n => n ? n.toFixed(2) : '-';
const cName = id => (DB.get('courses',[]).find(c=>c.id===id)||{name:'(deleted course)'}).name;
const charts = {};
function chart(id,type,labels,datasets,opt={}){
  if(charts[id]) charts[id].destroy();
  charts[id] = new Chart(document.getElementById(id),{type,data:{labels,datasets},options:Object.assign({responsive:true,plugins:{legend:{display:datasets.length>1}}},opt)});
}
function statsView(el,list,showCourseChart=true){
  const all = list.flatMap(f=>Object.values(f.ratings));
  const sat = all.length ? Math.round(all.filter(r=>r>=4).length/all.length*100) : 0;
  const dist=[1,2,3,4,5].map(n=>all.filter(r=>r===n).length);
  el.innerHTML = `<div class="cards"><div class="card"><small>Total Feedback</small><b>${list.length}</b></div>
   <div class="card"><small>Avg Course Rating</small><b>${fmt(avg(list,'q1'))}</b></div>
   <div class="card"><small>Avg Instructor Rating</small><b>${fmt(avg(list,'q2'))}</b></div>
   <div class="card"><small>Satisfaction (4-5 stars)</small><b>${sat}%</b></div></div>
   <div class="grid2"><div class="box"><h3>Rating Distribution</h3><canvas id="ch1"></canvas></div>
   ${showCourseChart?'<div class="box"><h3>Course-wise Average Rating</h3><canvas id="ch2"></canvas></div>':''}</div>
   <div class="box"><h3>Recent Comments</h3>${list.filter(f=>f.comment).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6).map(f=>
     `<div class="cm">${esc(f.comment)}<br><small>${esc(cName(f.courseId))} &middot; ${f.anonymous?'Anonymous':esc(f.studentName||'Student')} &middot; ${f.date.slice(0,10)}</small></div>`).join('')||'<p>No comments yet.</p>'}</div>`;
  chart('ch1','bar',['1★','2★','3★','4★','5★'],[{label:'Ratings',data:dist,backgroundColor:'#5fc4b8'}]);
  if(showCourseChart){ const cs=DB.get('courses',[]); chart('ch2','bar',cs.map(c=>c.code),[{label:'Avg course rating',data:cs.map(c=>+avg(list.filter(f=>f.courseId===c.id),'q1').toFixed(2)),backgroundColor:'#1c3a6b'}],{scales:{y:{min:0,max:5}}}); }
}
const myFeedback = () => { const u=me(), f=DB.get('feedback',[]); if(u.role==='admin') return f;
  const mine=DB.get('courses',[]).filter(c=>c.instructorId===u.id).map(c=>c.id); return f.filter(x=>mine.includes(x.courseId)); };

// ---------- Pages ----------
const pages = {
 dashboard(v){
   const u=me();
   if(u.role==='student'){
     const subs=DB.get('submissions',[]).filter(s=>s.studentId===u.id).map(s=>s.courseId);
     v.innerHTML=`<p>Welcome, ${esc(u.name)}. Choose a course to give feedback.</p><div class="box wrap"><table><tr><th>Code</th><th>Course</th><th>Instructor</th><th>Status</th></tr>
     ${DB.get('courses',[]).map(c=>`<tr><td>${esc(c.code)}</td><td>${esc(c.name)}</td><td>${esc((DB.get('users',[]).find(x=>x.id===c.instructorId)||{}).name||'-')}</td>
     <td>${subs.includes(c.id)?'✔ Submitted':`<a class="btn sm teal" href="feedback.html?course=${c.id}">Give feedback</a>`}</td></tr>`).join('')}</table></div>`;
   } else {
     const l=myFeedback(); v.innerHTML='<div id="st"></div><div id="extra"></div>';
     statsView($('#st'),l,u.role==='admin');
     if(u.role==='instructor'){ const mine=DB.get('courses',[]).filter(c=>c.instructorId===u.id);
       $('#extra').innerHTML=`<br><div class="box wrap"><h3>My Course Performance</h3><table><tr><th>Course</th><th>Feedback</th><th>Overall</th><th>Instructor</th><th>Content</th></tr>${mine.map(c=>{const x=l.filter(f=>f.courseId===c.id);
       return `<tr><td>${esc(c.name)}</td><td>${x.length}</td><td>${fmt(avg(x,'q1'))}</td><td>${fmt(avg(x,'q2'))}</td><td>${fmt(avg(x,'q3'))}</td></tr>`}).join('')}</table></div>`; }
   }
 },
 feedback(v){
   const u=me(), cs=DB.get('courses',[]), qs=DB.get('questions',[]), pre=new URLSearchParams(location.search).get('course');
   v.innerHTML=`<div class="box" style="max-width:720px"><div class="err" id="err"></div><label>Course</label><select id="course"><option value="">-- Select a course --</option>
   ${cs.map(c=>`<option value="${c.id}" ${c.id===pre?'selected':''}>${esc(c.code)} - ${esc(c.name)}</option>`).join('')}</select>
   ${qs.map((q,i)=>`<div class="q"><label>${i+1}. ${esc(q.text)}</label><div class="stars" data-q="${q.id}">${[1,2,3,4,5].map(n=>`<span data-v="${n}">★</span>`).join('')}</div></div>`).join('')}
   <label>Comments</label><textarea id="comment" rows="3"></textarea><label>Suggestions</label><textarea id="sugg" rows="3"></textarea>
   <label><input type="checkbox" id="anon" style="width:auto;margin-right:8px">Submit anonymously</label><br><br><button class="btn" id="sub">Submit Feedback</button></div>`;
   const val={};
   document.querySelectorAll('.stars').forEach(d=>d.onclick=e=>{ if(!e.target.dataset.v) return; val[d.dataset.q]=+e.target.dataset.v;
     d.querySelectorAll('span').forEach(s=>s.classList.toggle('on',+s.dataset.v<=val[d.dataset.q])); });
   $('#sub').onclick=()=>{
     const err=$('#err'), cid=$('#course').value; err.style.display='block';
     if(!cid) return err.textContent='Please select a course.';
     if(qs.some(q=>!val[q.id])) return err.textContent='Please give a star rating for every question.';
     if(DB.get('submissions',[]).some(s=>s.studentId===u.id&&s.courseId===cid)) return err.textContent='You have already submitted feedback for this course.';
     const anon=$('#anon').checked, fb=DB.get('feedback',[]);
     fb.push({id:uid(),courseId:cid,studentId:anon?null:u.id,studentName:anon?null:u.name,anonymous:anon,ratings:val,comment:$('#comment').value.trim(),suggestion:$('#sugg').value.trim(),date:new Date().toISOString()});
     DB.set('feedback',fb);
     const subs=DB.get('submissions',[]); subs.push({studentId:u.id,courseId:cid}); DB.set('submissions',subs); // separate list: blocks duplicates without linking a student to anonymous feedback
     v.innerHTML=`<div class="ok"><h3>Thank you!</h3>Your feedback for <b>${esc(cName(cid))}</b> was submitted${anon?' anonymously':''}.</div><a class="btn" href="student-dashboard.html">Back to dashboard</a>`;
   };
 },
 analytics(v){
   const cs=DB.get('courses',[]);
   v.innerHTML=`<div class="top"><select id="cf" style="max-width:300px"><option value="">All courses</option>${cs.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><button class="btn teal" id="csv">Export CSV</button></div><div id="st"></div>`;
   const get=()=>DB.get('feedback',[]).filter(f=>!$('#cf').value||f.courseId===$('#cf').value);
   const draw=()=>statsView($('#st'),get(),!$('#cf').value); $('#cf').onchange=draw; draw();
   $('#csv').onclick=()=>{ const qs=DB.get('questions',[]), q=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
     const rows=[['Date','Course','Student',...qs.map(x=>x.text),'Comment','Suggestion'].map(q).join(',')];
     get().forEach(f=>rows.push([f.date.slice(0,10),cName(f.courseId),f.anonymous?'Anonymous':f.studentName,...qs.map(x=>f.ratings[x.id]||''),f.comment,f.suggestion].map(q).join(',')));
     const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'})); a.download='feedback_report.csv'; a.click(); };
 },
 compare(v){
   const cs=DB.get('courses',[]), fb=DB.get('feedback',[]), rows=cs.map(c=>{const x=fb.filter(f=>f.courseId===c.id);return {c,n:x.length,a:avg(x,'q1'),i:avg(x,'q2'),t:avg(x,'q3')}});
   v.innerHTML=`<div class="box"><canvas id="cc" height="110"></canvas></div><br><div class="box wrap"><table><tr><th>Course</th><th>Avg Rating</th><th>Instructor</th><th>Content</th><th>Submissions</th></tr>
   ${rows.map(r=>`<tr><td>${esc(r.c.name)}</td><td>${fmt(r.a)}</td><td>${fmt(r.i)}</td><td>${fmt(r.t)}</td><td>${r.n}</td></tr>`).join('')}</table></div>`;
   chart('cc','bar',rows.map(r=>r.c.code),[{label:'Overall',data:rows.map(r=>+r.a.toFixed(2)),backgroundColor:'#1c3a6b'},{label:'Instructor',data:rows.map(r=>+r.i.toFixed(2)),backgroundColor:'#5fc4b8'},{label:'Content',data:rows.map(r=>+r.t.toFixed(2)),backgroundColor:'#9fb0cc'}],{scales:{y:{min:0,max:5}}});
 },
 courses(v){
   const draw=(editId)=>{ const cs=DB.get('courses',[]), ins=DB.get('users',[]).filter(u=>u.role==='instructor'), e=cs.find(c=>c.id===editId)||{};
     v.innerHTML=`<div class="box" style="max-width:520px"><h3>${editId?'Edit':'Add'} Course</h3><div class="err" id="err"></div><label>Code</label><input id="code" value="${esc(e.code||'')}"><label>Name</label><input id="name" value="${esc(e.name||'')}">
     <label>Instructor</label><select id="ins">${ins.map(i=>`<option value="${i.id}" ${i.id===e.instructorId?'selected':''}>${esc(i.name)}</option>`).join('')}</select><button class="btn" id="save">Save Course</button></div><br>
     <div class="box wrap"><table><tr><th>Code</th><th>Name</th><th>Instructor</th><th></th></tr>${cs.map(c=>`<tr><td>${esc(c.code)}</td><td>${esc(c.name)}</td><td>${esc((ins.find(i=>i.id===c.instructorId)||{}).name||'-')}</td>
     <td><button class="btn sm" data-e="${c.id}">Edit</button> <button class="btn sm red" data-d="${c.id}">Delete</button></td></tr>`).join('')}</table></div>`;
     $('#save').onclick=()=>{ const code=$('#code').value.trim(), name=$('#name').value.trim();
       if(!code||!name||!$('#ins').value){ $('#err').style.display='block'; return $('#err').textContent='Code, name and instructor are required.'; }
       let all=DB.get('courses',[]); if(editId) all=all.map(c=>c.id===editId?{...c,code,name,instructorId:$('#ins').value}:c); else all.push({id:uid(),code,name,instructorId:$('#ins').value});
       DB.set('courses',all); draw(); };
     v.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>draw(b.dataset.e));
     v.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ if(confirm('Delete this course and its feedback?')){ DB.set('courses',DB.get('courses',[]).filter(c=>c.id!==b.dataset.d)); DB.set('feedback',DB.get('feedback',[]).filter(f=>f.courseId!==b.dataset.d)); draw(); }});
   }; draw();
 },
 users(v){
   const draw=()=>{ const us=DB.get('users',[]);
     v.innerHTML=`<div class="box" style="max-width:520px"><h3>Add User</h3><div class="err" id="err"></div><label>Name</label><input id="n"><label>Email</label><input id="e" type="email"><label>Password (min 6)</label><input id="p"><label>Role</label><select id="r"><option>student</option><option>instructor</option><option>admin</option></select><button class="btn" id="add">Add User</button></div><br>
     <div class="box wrap"><table><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr>${us.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${u.id===me().id?'(you)':`<button class="btn sm red" data-d="${u.id}">Delete</button>`}</td></tr>`).join('')}</table></div>`;
     $('#add').onclick=()=>{ const n=$('#n').value.trim(), e=$('#e').value.trim().toLowerCase(), p=$('#p').value, er=$('#err'); er.style.display='block';
       if(!n||!/^\S+@\S+\.\S+$/.test(e)) return er.textContent='Enter a name and a valid email.'; if(p.length<6) return er.textContent='Password must be at least 6 characters.';
       if(us.some(u=>u.email===e)) return er.textContent='That email is already registered.';
       us.push({id:uid(),name:n,email:e,password:p,role:$('#r').value}); DB.set('users',us); draw(); };
     v.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ if(confirm('Delete this user?')){ DB.set('users',DB.get('users',[]).filter(u=>u.id!==b.dataset.d)); draw(); }});
   }; draw();
 },
 questions(v){
   const draw=()=>{ const qs=DB.get('questions',[]);
     v.innerHTML=`<div class="box" style="max-width:620px"><h3>Add Question</h3><input id="t" placeholder="e.g. How helpful were the assignments?"><button class="btn" id="add">Add</button>
     <p class="note">Q1 (overall), Q2 (instructor) and Q3 (content) feed the analytics, so they can be edited but not deleted.</p></div><br><div class="box wrap"><table>${qs.map((q,i)=>`<tr><td>${i+1}</td><td>${esc(q.text)}</td><td><button class="btn sm" data-e="${q.id}">Edit</button> ${['q1','q2','q3'].includes(q.id)?'':`<button class="btn sm red" data-d="${q.id}">Delete</button>`}</td></tr>`).join('')}</table></div>`;
     $('#add').onclick=()=>{ const t=$('#t').value.trim(); if(!t) return alert('Enter the question text.'); qs.push({id:'q'+uid(),text:t}); DB.set('questions',qs); draw(); };
     v.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ const q=qs.find(x=>x.id===b.dataset.e), t=prompt('Edit question:',q.text); if(t&&t.trim()){ q.text=t.trim(); DB.set('questions',qs); draw(); }});
     v.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ DB.set('questions',qs.filter(x=>x.id!==b.dataset.d)); draw(); });
   }; draw();
 }
};
const page = document.body.dataset.page;
if(pages[page]){ const v=shell(page); if(v) pages[page](v); }

// ---------- Login / Register ----------
function showErr(m){ const e=$('#err'); e.style.display='block'; e.textContent=m; }
if(page==='login') $('#f').onsubmit=e=>{ e.preventDefault();
  const em=$('#email').value.trim().toLowerCase(), pw=$('#pw').value;
  if(!em||!pw) return showErr('Enter email and password.');
  const u=DB.get('users',[]).find(x=>x.email===em&&x.password===pw);
  if(!u) return showErr('Invalid email or password.');
  DB.set('session',u); location.href=u.role+'-dashboard.html'; };
if(page==='register') $('#f').onsubmit=e=>{ e.preventDefault();
  const n=$('#name').value.trim(), em=$('#email').value.trim().toLowerCase(), pw=$('#pw').value, us=DB.get('users',[]);
  if(n.length<2) return showErr('Enter your full name.'); if(!/^\S+@\S+\.\S+$/.test(em)) return showErr('Enter a valid email.');
  if(pw.length<6) return showErr('Password must be at least 6 characters.'); if(pw!==$('#pw2').value) return showErr('Passwords do not match.');
  if(us.some(u=>u.email===em)) return showErr('This email is already registered.');
  us.push({id:uid(),name:n,email:em,password:pw,role:'student'}); DB.set('users',us); alert('Registered! Please log in.'); location.href='login.html'; };
