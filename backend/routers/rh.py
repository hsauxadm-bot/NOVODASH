"""
Router de Recursos Humanos
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.responses import StreamingResponse
from typing import Optional
from datetime import datetime, timezone
import os
import uuid
from pathlib import Path

from config import db
from models.rh import FuncionarioRH, CargoRH
from models.auth import User
from models.base import UserRole
from dependencies import require_auth, require_role
from utils.pdf_generator import gerar_ficha_funcionario
from utils.registro_funcionario_pdf import gerar_registro_funcionario

router = APIRouter(prefix="/rh", tags=["rh"])

# Diretório para upload de fotos
UPLOAD_DIR = Path("/app/backend/uploads/fotos")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/cargos")
async def listar_cargos(user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Listar todos os cargos"""
    cargos = await db.cargos_rh.find({}, {"_id": 0}).to_list(1000)
    return cargos


@router.post("/cargos")
async def criar_cargo(cargo: CargoRH, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Criar novo cargo"""
    cargo_dict = cargo.model_dump()
    cargo_dict['created_at'] = cargo_dict['created_at'].isoformat()
    await db.cargos_rh.insert_one(cargo_dict)
    return {"success": True, "id": cargo_dict['id']}


@router.put("/cargos/{cargo_id}")
async def atualizar_cargo(cargo_id: str, cargo: dict, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Atualizar cargo"""
    await db.cargos_rh.update_one({"id": cargo_id}, {"$set": cargo})
    return {"success": True}


@router.delete("/cargos/{cargo_id}")
async def deletar_cargo(cargo_id: str, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Deletar cargo"""
    await db.cargos_rh.delete_one({"id": cargo_id})
    return {"success": True}


@router.get("/funcionarios")
async def listar_funcionarios(status: Optional[str] = None, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Listar funcionarios"""
    query = {}
    if status:
        query["status"] = status
    funcionarios = await db.funcionarios_rh.find(query, {"_id": 0}).to_list(1000)
    return funcionarios


@router.post("/funcionarios")
async def criar_funcionario(funcionario: FuncionarioRH, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Cadastrar funcionario"""
    existente = await db.funcionarios_rh.find_one({"cpf": funcionario.cpf}, {"_id": 0})
    if existente:
        raise HTTPException(status_code=400, detail="CPF ja cadastrado")
    
    funcionario_dict = funcionario.model_dump()
    funcionario_dict['created_at'] = funcionario_dict['created_at'].isoformat()
    funcionario_dict['updated_at'] = funcionario_dict['updated_at'].isoformat()
    await db.funcionarios_rh.insert_one(funcionario_dict)
    return {"success": True, "id": funcionario_dict['id']}


@router.get("/funcionarios/{funcionario_id}")
async def get_funcionario(funcionario_id: str, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Obter detalhes do funcionario"""
    funcionario = await db.funcionarios_rh.find_one({"id": funcionario_id}, {"_id": 0})
    if not funcionario:
        raise HTTPException(status_code=404, detail="Funcionario nao encontrado")
    return funcionario


@router.put("/funcionarios/{funcionario_id}")
async def atualizar_funcionario(funcionario_id: str, funcionario: dict, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Atualizar dados do funcionario"""
    funcionario['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    result = await db.funcionarios_rh.update_one(
        {"id": funcionario_id},
        {"$set": funcionario}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Funcionário não encontrado")
    
    return {"success": True, "message": "Funcionário atualizado com sucesso"}


@router.post("/funcionarios/{funcionario_id}/foto")
async def upload_foto(funcionario_id: str, foto: UploadFile = File(...), user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Upload de foto 3x4 do funcionário"""
    
    # Validar tipo de arquivo
    if not foto.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="Arquivo deve ser uma imagem")
    
    # Gerar nome único para o arquivo
    extensao = foto.filename.split('.')[-1]
    nome_arquivo = f"{funcionario_id}_{uuid.uuid4().hex[:8]}.{extensao}"
    caminho_arquivo = UPLOAD_DIR / nome_arquivo
    
    # Salvar arquivo
    try:
        conteudo = await foto.read()
        with open(caminho_arquivo, 'wb') as f:
            f.write(conteudo)
        
        # Atualizar URL da foto no banco
        foto_url = f"/uploads/fotos/{nome_arquivo}"
        await db.funcionarios_rh.update_one(
            {"id": funcionario_id},
            {"$set": {"foto_url": foto_url, "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        return {"success": True, "foto_url": foto_url}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar foto: {str(e)}")


@router.delete("/funcionarios/{funcionario_id}")
async def deletar_funcionario(funcionario_id: str, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Deletar funcionario"""
    await db.funcionarios_rh.delete_one({"id": funcionario_id})
    return {"success": True}


@router.get("/dashboard")
async def dashboard_rh(user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Dashboard de RH com estatisticas"""
    total_funcionarios = await db.funcionarios_rh.count_documents({"status": "ativo"})
    total_cargos = await db.cargos_rh.count_documents({"ativo": True})
    funcionarios = await db.funcionarios_rh.find({"status": "ativo"}, {"_id": 0}).to_list(10000)
    folha_salarial = sum(f.get('salario', 0) for f in funcionarios)
    
    return {
        "total_funcionarios": total_funcionarios,
        "total_cargos": total_cargos,
        "folha_salarial": folha_salarial
    }


@router.get("/funcionarios/{funcionario_id}/formularios/fo06")
async def gerar_formulario_fo06(funcionario_id: str, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Gerar PDF da Ficha Individual do Funcionário (FO06)"""
    # Buscar dados do funcionário
    funcionario = await db.funcionarios_rh.find_one({"id": funcionario_id}, {"_id": 0})
    if not funcionario:
        raise HTTPException(status_code=404, detail="Funcionário não encontrado")
    
    # Gerar PDF
    try:
        pdf_buffer = gerar_ficha_funcionario(funcionario)
        
        # Retornar como download
        nome_arquivo = f"FO06_{funcionario.get('nome_completo', 'Funcionario').replace(' ', '_')}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={nome_arquivo}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")


@router.get("/funcionarios/{funcionario_id}/registro")
async def gerar_registro_funcionario_pdf(funcionario_id: str, user: User = Depends(require_role([UserRole.admin, UserRole.rh]))):
    """Gerar PDF do Registro de Funcionário Completo (2 páginas)"""
    # Buscar dados do funcionário
    funcionario = await db.funcionarios_rh.find_one({"id": funcionario_id}, {"_id": 0})
    if not funcionario:
        raise HTTPException(status_code=404, detail="Funcionário não encontrado")
    
    # Gerar PDF
    try:
        pdf_buffer = gerar_registro_funcionario(funcionario)
        
        # Retornar como download
        nome_arquivo = f"Registro_{funcionario.get('nome_completo', 'Funcionario').replace(' ', '_')}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={nome_arquivo}"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")

@router.post("/funcionarios/{funcionario_id}/gerar-formulario")
async def gerar_formulario_template(
    funcionario_id: str,
    request_body: dict,
    user: User = Depends(require_role([UserRole.admin, UserRole.rh]))
):
    """Gera um formulário baseado em um template do Controle de Formulários"""
    try:
        template_codigo = request_body.get('template_codigo')
        if not template_codigo:
            raise HTTPException(status_code=400, detail="template_codigo é obrigatório")
        
        # Buscar funcionário
        funcionario = await db.funcionarios_rh.find_one({"id": funcionario_id}, {"_id": 0})
        if not funcionario:
            raise HTTPException(status_code=404, detail="Funcionário não encontrado")
        
        # Buscar template
        template = await db.templates_formularios.find_one(
            {"codigo": template_codigo, "status": "ativo"},
            {"_id": 0}
        )
        if not template:
            raise HTTPException(status_code=404, detail=f"Template {template_codigo} não encontrado ou inativo")
        
        # Importar gerador de PDF com template
        from utils.pdf_form_generator import gerar_pdf_com_template
        
        # Gerar PDF usando o template
        pdf_buffer = gerar_pdf_com_template(funcionario, template)
        
        # Nome do arquivo
        nome_arquivo = f"{template['codigo']}_{funcionario['nome_completo'].replace(' ', '_')}.pdf"
        
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={nome_arquivo}"
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Erro ao gerar PDF: {str(e)}")