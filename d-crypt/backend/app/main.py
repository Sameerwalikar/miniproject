import pandas as pd
import io
import hashlib
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from app.modules.columExtraction import get_read_csv
from app.routers.prompts import router as prompts_router
from app.routers.quick_share import router as quick_share_router
from app.services.quick_share import quick_share_store


async def periodic_quick_share_cleanup():
    while True:
        try:
            await asyncio.sleep(30)
            quick_share_store.cleanup_expired()
        except asyncio.CancelledError:
            break
        except Exception:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    cleanup_task = asyncio.create_task(periodic_quick_share_cleanup())
    yield
    cleanup_task.cancel()
    try:
        await cleanup_task
    except asyncio.CancelledError:
        pass


app = FastAPI(title="D-Crypt API", version="0.1.0", lifespan=lifespan)

app.include_router(prompts_router, prefix="/api/v1/prompts", tags=["prompts"])
app.include_router(quick_share_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

allowed_files = (".csv", ".xlsx")

@app.post("/upload")
async def handle_csv_upload(file: UploadFile = File(...)):
    if not file.filename.endswith(allowed_files):
        return {"error": "invalid File Format"}
    try:
        file_content = await file.read()
        extractcolumn = get_read_csv(file_content, file.filename)
        return {
            "status": "success", 
            "filename": file.filename, 
            "columns": extractcolumn
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/redact")
async def redact_file(
    file: UploadFile = File(...),
    column: str = Form(...),
    action: str = Form(...),
    mask_value: str = Form("")
):
    content = await file.read()
    
    if file.filename.endswith('.csv'):
        df = pd.read_csv(io.BytesIO(content))
    else:
        df = pd.read_excel(io.BytesIO(content))

    if action == "drop":
        df = df.drop(columns=[column])
    elif action == "mask":
        df[column] = mask_value
    elif action == "hash":
        df[column] = df[column].astype(str).apply(lambda x: hashlib.sha256(x.encode()).hexdigest())

    stream = io.StringIO()
    df.to_csv(stream, index=False)
    
    response = StreamingResponse(iter([stream.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename=redacted_{file.filename}.csv"
    return response