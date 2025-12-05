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
async def listar_formularios():
    """Lista todos os templates de formulários"""
    formularios = await db.templates_formularios.find({}, {"_id": 0}).to_list(1000)
    return formularios

@router.get("/{formulario_id}", response_model=TemplateFormulario)
async def buscar_formulario(formulario_id: str):
    """Busca um template de formulário por ID"""
    formulario = await db.templates_formularios.find_one({"id": formulario_id}, {"_id": 0})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    return formulario

@router.get("/codigo/{codigo}", response_model=TemplateFormulario)
async def buscar_formulario_por_codigo(codigo: str):
    """Busca um template de formulário por código"""
    formulario = await db.templates_formularios.find_one({"codigo": codigo}, {"_id": 0})
    if not formulario:
        raise HTTPException(status_code=404, detail="Formulário não encontrado")
    return formulario

@router.post("/", response_model=TemplateFormulario)
async def criar_formulario(
    formulario: TemplateFormularioCreate,
    user = Depends(require_auth)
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
        "created_by": user.id
    }
    
    await db.templates_formularios.insert_one(novo_formulario)
    
    return novo_formulario

@router.put("/{formulario_id}", response_model=TemplateFormulario)
async def atualizar_formulario(
    formulario_id: str,
    formulario_update: TemplateFormularioUpdate,
    user = Depends(require_auth)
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
    user = Depends(require_auth)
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
    user = Depends(require_auth)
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
    user = Depends(require_auth)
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

@router.post("/importar")
async def importar_template(
    arquivo: UploadFile = File(...),
    user = Depends(require_auth)
):
    """
    Importa um template de formulário a partir de um arquivo PDF
    Analisa a estrutura e cria um template editável
    """
    try:
        # Validar tipo de arquivo
        if not arquivo.filename.endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Apenas arquivos PDF são suportados")
        
        # Salvar arquivo temporariamente
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as temp_file:
            content = await arquivo.read()
            temp_file.write(content)
            temp_path = temp_file.name
        
        # Analisar o PDF e extrair estrutura
        from utils.pdf_analyzer import analisar_pdf_formulario
        
        analise = analisar_pdf_formulario(temp_path)
        
        # Limpar arquivo temporário
        os.unlink(temp_path)
        
        # Gerar código único se não encontrado
        codigo = analise.get('codigo', f"FORM_{str(uuid4())[:8].upper()}")
        
        # Verificar se código já existe
        existe = await db.templates_formularios.find_one({"codigo": codigo})
        if existe:
            codigo = f"{codigo}_{str(uuid4())[:4].upper()}"
        
        # Criar novo template
        now = datetime.now(timezone.utc).isoformat()
        novo_template = {
            "id": str(uuid4()),
            "codigo": codigo,
            "nome": analise.get('nome', arquivo.filename.replace('.pdf', '')),
            "tipo": analise.get('tipo', 'Formulário'),
            "revisao_atual": analise.get('revisao', '00'),
            "logo_url": None,
            "status": "ativo",
            "header_config": analise.get('header_config', {}),
            "conteudo_secoes": analise.get('secoes', []),
            "historico_revisoes": [],
            "created_at": now,
            "updated_at": now,
            "created_by": user.id,
            "descricao": f"Importado de {arquivo.filename}",
            "arquivo_original_url": None
        }
        
        await db.templates_formularios.insert_one(novo_template)
        
        return {
            "success": True,
            "id": novo_template["id"],
            "codigo": codigo,
            "message": "Template importado com sucesso. Agora você pode editá-lo."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Erro ao importar template: {str(e)}")
