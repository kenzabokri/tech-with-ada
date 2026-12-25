/* Runs SQL on a small training database that is created again for every query. */
let SQL=null;
const DATA=`
CREATE TABLE students(id INTEGER PRIMARY KEY, name TEXT, age INTEGER, city TEXT);
INSERT INTO students VALUES (1,'Ada',21,'Tunis'),(2,'Alan',19,'Sfax'),(3,'Grace',23,'Tunis'),(4,'Lina',20,'Sousse'),(5,'Sami',22,'Sfax'),(6,'Yasmine',19,'Tunis'),(7,'Omar',25,NULL),(8,'Nour',24,'Tunis');
CREATE TABLE courses(id INTEGER PRIMARY KEY, title TEXT);
INSERT INTO courses VALUES (1,'Python'),(2,'Databases'),(3,'Machine learning');
CREATE TABLE grades(student_id INTEGER, course_id INTEGER, score INTEGER);
INSERT INTO grades VALUES (1,1,18),(1,2,15),(1,3,17),(2,1,12),(2,2,9),(3,1,16),(3,3,19),(4,2,11),(5,1,14),(5,3,13),(6,2,16);`;
/* The last SELECT gives the table. An empty result keeps its column names. */
function ask(q){
  const db=new SQL.Database();
  try{
    db.run(DATA);let last={cols:[],rows:[]};
    for(const st of db.iterateStatements(q)){
      const cols=st.getColumnNames(),rows=[];
      while(st.step()&&rows.length<200)rows.push(st.get());
      if(cols.length)last={cols,rows};
    }
    return last;
  }finally{db.close()}
}
self.onmessage=async({data:{code,sol}})=>{
  try{
    if(!SQL){importScripts("sql-asm.js");SQL=await initSqlJs()}
    postMessage({ready:1});
  }catch(e){postMessage({ko:String(e&&e.message||e)});return}
  try{
    const r=ask(code),w=sol?ask(sol):null,val=v=>typeof v==="number"?Math.round(v*1e6)/1e6:v,same=w&&JSON.stringify(r.rows.map(x=>x.map(val)))===JSON.stringify(w.rows.map(x=>x.map(val)));
    let text="";
    if(w&&!same){
      const sorted=x=>JSON.stringify(x.rows.map(y=>JSON.stringify(y.map(val))).sort());
      text=!r.cols.length?"Your query gives no table. Start with SELECT.":r.cols.length!==w.cols.length?`Your table has ${r.cols.length} column${r.cols.length>1?"s":""}. We expected ${w.cols.length}.`
        :r.rows.length!==w.rows.length?`Your table has ${r.rows.length} row${r.rows.length===1?"":"s"}. We expected ${w.rows.length}.`
        :sorted(r)===sorted(w)?"The rows are right, but not their order. Look at ORDER BY.":"The size is right, but some values are different.";
    }
    postMessage({ok:!w||!!same,table:r,text});
  }catch(e){postMessage({ok:false,text:"SQL error: "+(e&&e.message||e)})}
};
