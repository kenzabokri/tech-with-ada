/* Runs the learner's Python in the background, so an endless loop never blocks the page.
   MicroPython (small, always here) for normal exercises. Pyodide (large, from the internet) for numpy and pandas. */
let out="",engine=null,kind="";
const DRIVER=`
import sys, json, io
def __check(ok, text):
    if not ok:
        raise AssertionError(text)
def __same(got, want, name):
    if got != want:
        raise AssertionError("%s: your code gives %r, but we expected %r." % (name, got, want))
def __near(got, want, name):
    if not isinstance(got, (int, float)):
        raise AssertionError("%s: your code gives %r, but we expected a number close to %r." % (name, got, want))
    if not abs(got - want) < 0.001:
        raise AssertionError("%s: your code gives %r, but we expected about %r." % (name, got, want))
def __noinput(*a):
    raise RuntimeError("input() does not work here. Give the value directly in the code.")
def __trace(e):
    if hasattr(sys, "print_exception"):
        b = io.StringIO()
        sys.print_exception(e, b)
        return b.getvalue()
    import traceback
    return "".join(traceback.format_exception(e))
try:
    from collections import Counter, defaultdict
except ImportError:
    # The small engine has no Counter and no defaultdict: here are simple ones.
    import collections as __c
    class Counter(dict):
        def __init__(self, items=()):
            super().__init__()
            self.update(items)
        def update(self, items):
            if isinstance(items, dict):
                for k in items:
                    self[k] = self[k] + items[k]
            else:
                for k in items:
                    self[k] = self[k] + 1
        def __getitem__(self, k):
            return self.get(k, 0)
        def most_common(self, n=None):
            r = sorted(self.items(), key=lambda p: p[1], reverse=True)
            return r if n is None else r[:n]
    class defaultdict(dict):
        def __init__(self, make=None):
            super().__init__()
            self.make = make
        def __getitem__(self, k):
            if k not in self:
                self[k] = self.make()
            return self.get(k)
    class __Mod:
        pass
    __m = __Mod()
    for __n in ("OrderedDict", "namedtuple", "deque"):
        if hasattr(__c, __n):
            setattr(__m, __n, getattr(__c, __n))
    __m.Counter, __m.defaultdict = Counter, defaultdict
    sys.modules["collections"] = __m
def __dict(x=(), **more):
    r = {k: x[k] for k in x} if isinstance(x, dict) else dict(x)
    r.update(more)
    return r
def __run(code, test):
    g = {"__name__": "__main__", "input": __noinput}
    if "dict(Counter" in code or "dict(counts" in code or "dict(c)" in code:
        g["dict"] = __dict
    try:
        exec(compile(code, "your code", "exec"), g)
        if test:
            g["check"], g["same"], g["near"] = __check, __same, __near
            exec(compile(test, "test", "exec"), g)
    except BaseException as e:
        return json.dumps({"ok": False, "type": type(e).__name__, "text": str(e), "trace": __trace(e)})
    return json.dumps({"ok": True})
`;
const add=t=>{if(out.length<8000)out+=t+"\n"};
async function load(big){
  if(big){
    const base="https://cdn.jsdelivr.net/pyodide/v314.0.8/full/",{loadPyodide}=await import(base+"pyodide.mjs");
    engine=await loadPyodide({indexURL:base,stdout:add,stderr:add});
    await engine.loadPackage(big==="pd"?["numpy","pandas"]:["numpy"]);
  }else{
    const [{loadMicroPython},wasm]=await Promise.all([import("./micropython.js"),import("./micropython-wasm.js")]);
    const s=atob(wasm.default),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
    const real=self.fetch;
    self.fetch=async()=>new Response(b,{headers:{"Content-Type":"application/wasm"}});
    try{engine=await loadMicroPython({url:"micropython.wasm",stdout:add,stderr:add,heapsize:8<<20})}finally{self.fetch=real}
  }
  engine.runPython(DRIVER);kind=big||"py";
}
self.onmessage=async({data:{code,test,big}})=>{
  try{
    if(!engine||kind!==(big||"py"))await load(big);
    postMessage({ready:1});out="";
    engine.globals.set("__code",code);engine.globals.set("__test",test||"");
    engine.runPython("__result = __run(__code, __test)");
    postMessage({...JSON.parse(engine.globals.get("__result")),out});
  }catch(e){postMessage({ko:String(e&&e.message||e)})}
};
