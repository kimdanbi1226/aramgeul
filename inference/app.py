"""CPU inference service. No user text is persisted or logged."""
import os, sys, threading, time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from huggingface_hub import snapshot_download
from contextlib import asynccontextmanager

model = None
lock = threading.Lock()
@asynccontextmanager
async def lifespan(app):
    global model
    p = snapshot_download("onelastkissforme/dadeum-gec-small", revision="b15520287b04803da93c3f78e509c6c905d45df1")
    sys.path.insert(0,p)
    from dadeum_correct import Corrector
    model = Corrector(p)
    yield

app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["https://kimdanbi1226.github.io","http://localhost:8765"], allow_methods=["POST","GET"], allow_headers=["Content-Type"])
class Request(BaseModel):
    text: str = Field(min_length=1,max_length=500)
@app.get("/health")
def health():
    return {"ready":model is not None}
@app.post("/correct")
def correct(req: Request):
    if not model: raise HTTPException(503,"Model unavailable")
    if not lock.acquire(timeout=2): raise HTTPException(503,"Busy")
    try:
        t=time.perf_counter()
        output=model.correct(req.text)
        if not isinstance(output,str) or not output.strip(): raise HTTPException(502,"Invalid prediction")
        return {"output":output,"elapsedMs":round((time.perf_counter()-t)*1000,2),"model":"dadeum-gec-small"}
    finally:
        lock.release()
