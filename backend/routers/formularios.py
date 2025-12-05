from fastapi import APIRouter, HTTPException, UploadFile, File, Depends
from typing import List
from datetime import datetime, timezone
from uuid import uuid4
import os
import shutil
from motor.motor_asyncio import AsyncIOMotorClient

from models.formularios import (
    TemplateFormulario,
    TemplateFormularioCreate,
    TemplateFormularioUpdate,
    NovaRevisao,
    RevisaoHistorico
)
from dependencies import require_auth
from config import db

router = APIRouter(prefix="/api/formularios", tags=["Formulários"])

UPLOAD_DIR_LOGOS = "/app/backend/uploads/logos"
os.makedirs(UPLOAD_DIR_LOGOS, exist_ok=True)

@router.get("/", response_model=List[TemplateFormulario])
async def listar_formularios(db = Depends(get_db)):
    """Lista todos os templates de formulários"""
    formularios = await db.templates_formularios.find({}, {"_id": 0}).to_list(1000)
    return formularios

@router.get("/{formulario_id}", response_model=TemplateFormulario)
async def buscar_formulario(formulario_id: str, db = Depends(get_db)):
    """Busca um template de formulário por ID"""
    formulario = await db.templates_formularios.find_one({"id": formulario_id}, {"_id": 0})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    return formulario

@router.get("/codigo/{codigo}", response_model=TemplateFormulario)
async def buscar_formulario_por_codigo(codigo: str, db = Depends(get_db)):
    """Busca um template de formulário por código"""
    formulario = await db.templates_formularios.find_one({"codigo": codigo}, {"_id": 0})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    return formulario

@router.post("/", response_model=TemplateFormulario)
async def criar_formulario(
    formulario: TemplateFormularioCreate,
    user = Depends(get_current_user),
    db = Depends(get_db)
):
    """Cria um novo template de formulário"""
    
    # Verificar se o código já existe
    existe = await db.templates_formularios.find_one({"codigo": formulario.codigo})
    if existe:
        raise HTTPException(status_code=400, detail="Código de formulário já existe")
    
    now = datetime.now(timezone.utc).isoformat()
    
    novo_formulario = {
        "id": str(uuid4()),
        **formulario.dict(),
        "logo_url": None,
        "historico_revisoes": [],
        "created_at": now,
        "updated_at": now,
        "created_by": user.get("id")
    }
    
    await db.templates_formularios.insert_one(novo_formulario)
    
    return novo_formulario

@router.put("/{formulario_id}", response_model=TemplateFormulario)
async def atualizar_formulario(
    formulario_id: str,
    formulario_update: TemplateFormularioUpdate,
    user = Depends(get_current_user),
    db = Depends(get_db)
):
    """Atualiza um template de formulário"""
    
    formulario_existente = await db.templates_formularios.find_one({"id": formulario_id})
    if not formulario_existente:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    
    update_data = {k: v for k, v in formulario_update.dict(exclude_unset=True).items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.templates_formularios.update_one(
        {"id": formulario_id},
        {"$set": update_data}
    )
    
    formulario_atualizado = await db.templates_formularios.find_one({"id": formulario_id}, {"_id": 0})
    return formulario_atualizado

@router.delete("/{formulario_id}")
async def deletar_formulario(
    formulario_id: str,
    user = Depends(get_current_user),
    db = Depends(get_db)
):
    """Deleta um template de formulário"""
    
    formulario = await db.templates_formularios.find_one({"id": formulario_id})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    
    # Remover logo se existir
    if formulario.get("logo_url"):
        logo_path = f"/app/backend{formulario['logo_url']}"
        if os.path.exists(logo_path):
            os.remove(logo_path)
    
    await db.templates_formularios.delete_one({"id": formulario_id})
    
    return {"message": "Formulário deletado com sucesso"}

@router.post("/{formulario_id}/logo")
async def upload_logo(
    formulario_id: str,
    logo: UploadFile = File(...),
    user = Depends(get_current_user),
    db = Depends(get_db)
):
    """Faz upload do logo para um formulário"""
    
    formulario = await db.templates_formularios.find_one({"id": formulario_id})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    
    # Remover logo antigo se existir
    if formulario.get("logo_url"):
        old_logo_path = f"/app/backend{formulario['logo_url']}"
        if os.path.exists(old_logo_path):
            os.remove(old_logo_path)
    
    # Salvar novo logo
    file_extension = os.path.splitext(logo.filename)[1]
    new_filename = f"logo_{formulario_id}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR_LOGOS, new_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(logo.file, buffer)
    
    logo_url = f"/uploads/logos/{new_filename}"
    
    await db.templates_formularios.update_one(
        {"id": formulario_id},
        {"$set": {"logo_url": logo_url, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"logo_url": logo_url, "message": "Logo atualizado com sucesso"}

@router.post("/{formulario_id}/revisoes", response_model=TemplateFormulario)
async def adicionar_revisao(
    formulario_id: str,
    revisao: NovaRevisao,
    user = Depends(get_current_user),
    db = Depends(get_db)
):
    """Adiciona uma nova revisão ao histórico do formulário"""
    
    formulario = await db.templates_formularios.find_one({"id": formulario_id})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    
    nova_revisao = RevisaoHistorico(
        **revisao.dict(),
        data_revisao=datetime.now(timezone.utc).isoformat()
    )
    
    await db.templates_formularios.update_one(
        {"id": formulario_id},
        {
            "$push": {"historico_revisoes": nova_revisao.dict()},
            "$set": {
                "revisao_atual": revisao.numero_revisao,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    formulario_atualizado = await db.templates_formularios.find_one({"id": formulario_id}, {"_id": 0})
    return formulario_atualizado

@router.get("/tipos/lista")
async def listar_tipos():
    """Lista os tipos de formulários disponíveis"""
    return {
        "tipos": [
            "Instrução de Trabalho",
            "Procedimento Operacional",
            "Formulário",
            "Registro",
            "Manual",
            "Checklist",
            "Outro"
        ]
    }
