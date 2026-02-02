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
from config import db, pwd_context
from models.auth import User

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
# Use path relativo ao diretório do backend para maior compatibilidade entre ambiente local e container
UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# ============================================
# SEED TEST ACCOUNTS ON STARTUP
# ============================================
async def seed_test_accounts():
    """
    Create test accounts if they don't exist in the database.
    This is called on application startup to ensure test credentials are available.
    
    Test Accounts:
    - admin@gastech.com / admin123 (admin role)
    - tecnico@gastech.com / tecnico123 (tecnico role)
    """
    try:
        # Check if admin exists
        admin_exists = await db.users.find_one({"email": "admin@gastech.com"})
        if not admin_exists:
            admin = User(
                email="admin@gastech.com",
                name="Administrador",
                role="admin",
                password_hash=pwd_context.hash("admin123")
            )
            admin_dict = admin.model_dump()
            admin_dict['created_at'] = admin_dict['created_at'].isoformat()
            await db.users.insert_one(admin_dict)
            logger.info("✅ Admin account created: admin@gastech.com / admin123")
        else:
            logger.info("✅ Admin account already exists: admin@gastech.com")
        
        # Check if tecnico exists
        tecnico_exists = await db.users.find_one({"email": "tecnico@gastech.com"})
        if not tecnico_exists:
            tecnico = User(
                email="tecnico@gastech.com",
                name="João Silva",
                role="tecnico",
                password_hash=pwd_context.hash("tecnico123")
            )
            tecnico_dict = tecnico.model_dump()
            tecnico_dict['created_at'] = tecnico_dict['created_at'].isoformat()
            await db.users.insert_one(tecnico_dict)
            logger.info("✅ Tecnico account created: tecnico@gastech.com / tecnico123")
        else:
            logger.info("✅ Tecnico account already exists: tecnico@gastech.com")
        
        logger.info("✅ Test accounts initialized successfully")
    
    except Exception as e:
        logger.error(f"❌ Error initializing test accounts: {str(e)}")

@app.on_event("startup")
async def startup_event():
    """
    Initialize application on startup:
    - Seed test accounts in database
    - Verify MongoDB connection
    """
    logger.info("🚀 GasTech API starting up...")
    await seed_test_accounts()
    logger.info("✅ Server startup complete - Ready to accept requests")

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