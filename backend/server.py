"""
Server FastAPI Refatorado - ERP/FSM GasTech
Estrutura modular com routers separados
"""
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
import logging
from pathlib import Path

# Importar routers
from routers import auth, frota, rh, clientes, financeiro, formularios, rastreamento, configuracoes, os, notificacoes

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Criar aplicação FastAPI
app = FastAPI(
    title="ERP/FSM GasTech API",
    description="Sistema de Gestão Empresarial e Field Service Management",
    version="2.0.0"
)

# Configurar CORS
# Quando allow_credentials=True, não podemos usar allow_origins=["*"]
# Precisamos especificar as origens permitidas
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://field-service-erp.preview.emergentagent.com",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar routers
app.include_router(auth.router, prefix="/api")
app.include_router(frota.router, prefix="/api")
app.include_router(rh.router, prefix="/api")
app.include_router(clientes.router, prefix="/api")
app.include_router(financeiro.router, prefix="/api")
app.include_router(formularios.router)
app.include_router(rastreamento.router)
app.include_router(configuracoes.router)
app.include_router(os.router)
app.include_router(notificacoes.router)

# Servir arquivos estáticos (fotos dos funcionários)
UPLOAD_DIR = Path("/app/backend/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Health check endpoint
@app.get("/")
async def root():
    return JSONResponse({
        "status": "ok",
        "message": "ERP/FSM GasTech API v2.0 - Refatorado",
        "routers": ["auth", "frota", "rh", "clientes", "financeiro"]
    })


@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "2.0.0"}


# Tratamento de erros global
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Global error: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
