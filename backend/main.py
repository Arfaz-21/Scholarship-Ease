from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.formparsers import MultiPartParser

import scholar_api as ease
from scholar_finder import router as finder_router

MultiPartParser.spool_max_size = 5300000
MultiPartParser.max_file_size = 5300000


@asynccontextmanager
async def lifespan(app):
    ease.init()
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Citizen Services Scholarship Backend",
    version="1.0.0",
    description="ScholarEase preparation workspace with local OCR",
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=False,
    expose_headers=["X-Pages"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health Check
@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0", "database": "SQLite"}


app.include_router(ease.router)
app.include_router(finder_router)


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    return JSONResponse(
        {"detail": "Check the required fields and formats"}, status_code=422
    )


@app.middleware("http")
async def transport(request: Request, call_next):
    local = (
        ease.LOCAL
        and request.client
        and request.client.host in ("127.0.0.1", "::1", "testclient")
        and request.url.hostname in ("localhost", "127.0.0.1", "testserver", "::1")
    )
    if not local and request.url.scheme != "https":
        return JSONResponse({"detail": "HTTPS required"}, status_code=403)
    if request.method in ("POST", "PUT") and (
        not request.headers.get("content-length", "").isdigit()
        or int(request.headers["content-length"]) > 5300000
    ):
        return JSONResponse(
            {"detail": "Request exceeds limit or length missing"}, status_code=413
        )
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000, access_log=False)
