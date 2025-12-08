"""
Router de gestao financeira e despesas
"""
from fastapi import APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.responses import JSONResponse
from typing import Optional
from datetime import datetime, timezone
import base64
import uuid

from config import db
from models.financeiro import DespesaCampo, AprovacaoDespesa, Equipe
from models.auth import User
from models.base import UserRole
from dependencies import require_auth, require_role

router = APIRouter(prefix="", tags=["financeiro"])


@router.post("/equipes/login")
async def login_equipe(credentials: dict):
    """Login de equipe para rastreamento"""
    from config import pwd_context
    
    email = credentials.get('email')
    senha = credentials.get('senha')
    
    if not email or not senha:
        raise HTTPException(status_code=400, detail="Email e senha são obrigatórios")
    
    # Buscar equipe pelo email
    equipe = await db.equipes.find_one({"email": email}, {"_id": 0})
    
    if not equipe:
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    # Verificar senha
    senha_hash = equipe.get('senha_hash', '')
    if not senha_hash or not pwd_context.verify(senha, senha_hash):
        raise HTTPException(status_code=401, detail="Email ou senha inválidos")
    
    # Retornar dados da equipe (sem senha)
    equipe.pop('senha_hash', None)
    return equipe


@router.get("/equipes")
async def listar_equipes(user: User = Depends(require_auth)):
    """Listar equipes"""
    equipes = await db.equipes.find({"ativa": True}, {"_id": 0}).to_list(1000)
    return equipes


@router.post("/equipes")
async def criar_equipe(equipe: Equipe, user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))):
    """Criar equipe e cria automaticamente um usuário técnico para login"""
    from config import pwd_context
    from uuid import uuid4
    
    equipe_dict = equipe.model_dump()
    equipe_dict['created_at'] = equipe_dict['created_at'].isoformat()
    
    # Guardar senha para criar usuário técnico
    senha_original = equipe_dict.get('senha')
    email_equipe = equipe_dict.get('email')
    nome_equipe = equipe_dict.get('nome', 'Equipe')
    
    # Hash da senha para a equipe
    if senha_original:
        equipe_dict['senha_hash'] = pwd_context.hash(senha_original)
        del equipe_dict['senha']
    
    # Inserir equipe
    await db.equipes.insert_one(equipe_dict)
    
    # Criar usuário técnico automaticamente se email e senha foram fornecidos
    if email_equipe and senha_original:
        # Verificar se já existe usuário com este email
        usuario_existente = await db.users.find_one({"email": email_equipe})
        
        if not usuario_existente:
            # Criar novo usuário técnico
            novo_usuario = {
                "id": str(uuid4()),
                "email": email_equipe,
                "password_hash": pwd_context.hash(senha_original),
                "name": nome_equipe,  # Usar nome da equipe
                "role": "tecnico",
                "picture": None,
                "created_at": equipe_dict['created_at']
            }
            await db.users.insert_one(novo_usuario)
            
            # Atualizar equipe com referência ao usuário técnico
            await db.equipes.update_one(
                {"id": equipe_dict['id']},
                {"$set": {"user_id": novo_usuario["id"]}}
            )
            
            return {
                "success": True, 
                "id": equipe_dict['id'],
                "message": "Equipe e usuário técnico criados com sucesso",
                "user_created": True
            }
        else:
            return {
                "success": True, 
                "id": equipe_dict['id'],
                "message": "Equipe criada. Usuário com este email já existe.",
                "user_created": False
            }
    
    return {"success": True, "id": equipe_dict['id']}


@router.put("/equipes/{equipe_id}")
async def atualizar_equipe(equipe_id: str, equipe: dict, user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))):
    """Atualizar equipe e sincronizar com usuário técnico"""
    from config import pwd_context
    
    # Buscar equipe atual
    equipe_atual = await db.equipes.find_one({"id": equipe_id}, {"_id": 0})
    if not equipe_atual:
        raise HTTPException(status_code=404, detail="Equipe não encontrada")
    
    senha_original = None
    email_novo = equipe.get('email')
    
    # Hash da senha se fornecida
    if equipe.get('senha'):
        senha_original = equipe['senha']
        equipe['senha_hash'] = pwd_context.hash(senha_original)
        del equipe['senha']
    
    # Atualizar equipe
    await db.equipes.update_one({"id": equipe_id}, {"$set": equipe})
    
    # Sincronizar usuário técnico se existir
    email_equipe = email_novo or equipe_atual.get('email')
    
    if email_equipe:
        usuario = await db.users.find_one({"email": email_equipe})
        
        if usuario:
            # Atualizar usuário existente
            update_user = {}
            
            # Atualizar senha se foi alterada
            if senha_original:
                update_user['password_hash'] = pwd_context.hash(senha_original)
            
            # Atualizar nome se foi alterado
            if equipe.get('nome'):
                update_user['name'] = equipe['nome']
            
            if update_user:
                await db.users.update_one(
                    {"id": usuario["id"]},
                    {"$set": update_user}
                )
                
                return {
                    "success": True,
                    "message": "Equipe e usuário técnico atualizados",
                    "user_synced": True
                }
    
    return {"success": True}


@router.delete("/equipes/{equipe_id}")
async def deletar_equipe(equipe_id: str, user: User = Depends(require_role([UserRole.admin]))):
    """Deletar equipe"""
    await db.equipes.update_one({"id": equipe_id}, {"$set": {"ativa": False}})
    return {"success": True}


@router.get("/despesas-campo")
async def get_despesas(user: User = Depends(require_auth), status: Optional[str] = None, tipo: Optional[str] = None, limit: int = 100, skip: int = 0):
    """Listar despesas de campo"""
    query = {}
    if user.role not in [UserRole.admin, UserRole.financeiro]:
        query["usuario_id"] = user.id
    if status:
        query["status"] = status
    if tipo:
        query["tipo"] = tipo
    
    despesas = await db.despesas_campo.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    total = await db.despesas_campo.count_documents(query)
    
    return JSONResponse({"despesas": despesas, "total": total, "skip": skip, "limit": limit})


@router.post("/despesas-campo")
async def create_despesa(
    tipo: str = Form(...),
    valor: float = Form(...),
    data: str = Form(...),
    quantidade_tecnicos: int = Form(1),
    descricao: Optional[str] = Form(None),
    equipe_id: Optional[str] = Form(None),
    equipe_nome: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    comprovante: UploadFile = File(None),
    user: User = Depends(require_auth)
):
    """Criar despesa de campo"""
    comprovante_base64 = None
    if comprovante:
        contents = await comprovante.read()
        comprovante_base64 = base64.b64encode(contents).decode('utf-8')
    
    despesa_data = {
        "id": str(uuid.uuid4()),
        "tecnico_id": user.id,
        "tecnico_nome": user.name,
        "usuario_id": user.id,
        "usuario_nome": user.name,
        "tipo": tipo,
        "valor": valor,
        "descricao": descricao or f"Despesa de {tipo}",
        "data": datetime.fromisoformat(data).isoformat(),
        "quantidade_tecnicos": quantidade_tecnicos,
        "equipe_id": equipe_id,
        "equipe_nome": equipe_nome,
        "latitude": latitude,
        "longitude": longitude,
        "comprovante_base64": comprovante_base64,
        "forma_pagamento": "Dinheiro",
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.despesas_campo.insert_one(despesa_data)
    return JSONResponse({"message": "Despesa criada com sucesso", "id": despesa_data["id"]})


@router.get("/despesas-campo/{despesa_id}/comprovante")
async def get_comprovante(despesa_id: str, user: User = Depends(require_auth)):
    """Obter comprovante da despesa"""
    despesa = await db.despesas_campo.find_one({"id": despesa_id}, {"_id": 0})
    if not despesa:
        raise HTTPException(status_code=404, detail="Despesa nao encontrada")
    if user.role not in [UserRole.admin, UserRole.financeiro]:
        if despesa.get("usuario_id") != user.id:
            raise HTTPException(status_code=403, detail="Sem permissao")
    if not despesa.get("comprovante_base64"):
        raise HTTPException(status_code=404, detail="Comprovante nao encontrado")
    return JSONResponse({"comprovante": despesa["comprovante_base64"]})


@router.get("/despesas-campo/estatisticas")
async def get_estatisticas_despesas(user: User = Depends(require_auth)):
    """Estatisticas de despesas"""
    query = {}
    if user.role not in [UserRole.admin, UserRole.financeiro]:
        query["usuario_id"] = user.id
    
    despesas = await db.despesas_campo.find(query, {"_id": 0}).to_list(10000)
    total_despesas = len(despesas)
    total_valor = sum(d.get("valor", 0) for d in despesas)
    
    pendentes = [d for d in despesas if d.get("status") == "pendente"]
    aprovadas = [d for d in despesas if d.get("status") == "aprovada"]
    rejeitadas = [d for d in despesas if d.get("status") == "rejeitada"]
    
    por_tipo = {}
    for d in despesas:
        tipo = d.get("tipo", "outros")
        if tipo not in por_tipo:
            por_tipo[tipo] = {"count": 0, "total": 0}
        por_tipo[tipo]["count"] += 1
        por_tipo[tipo]["total"] += d.get("valor", 0)
    
    return JSONResponse({
        "total_despesas": total_despesas,
        "total_valor": total_valor,
        "pendentes": {"count": len(pendentes), "total": sum(d.get("valor", 0) for d in pendentes)},
        "aprovadas": {"count": len(aprovadas), "total": sum(d.get("valor", 0) for d in aprovadas)},
        "rejeitadas": {"count": len(rejeitadas), "total": sum(d.get("valor", 0) for d in rejeitadas)},
        "por_tipo": por_tipo
    })


@router.patch("/despesas-campo/{despesa_id}/aprovar")
async def aprovar_despesa(despesa_id: str, data: AprovacaoDespesa, user: User = Depends(require_role([UserRole.admin, UserRole.financeiro]))):
    """Aprovar/rejeitar despesa"""
    result = await db.despesas_campo.update_one({"id": despesa_id}, {"$set": {"status": data.status}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Despesa nao encontrada")
    return {"message": "Status atualizado"}


@router.get("/dashboard-adm/resumo-financeiro")
async def get_resumo_financeiro(mes: str, user: User = Depends(require_auth)):
    """Resumo financeiro do mes para dashboard administrativo"""
    # Parse mes (formato: YYYY-MM)
    try:
        ano, mes_num = mes.split('-')
        ano = int(ano)
        mes_num = int(mes_num)
    except:
        raise HTTPException(status_code=400, detail="Formato de mes invalido. Use YYYY-MM")
    
    # Calcular total de despesas do mes
    despesas = await db.despesas_campo.find({}, {"_id": 0}).to_list(10000)
    despesas_mes = [d for d in despesas if d.get('data', '').startswith(mes)]
    total_despesas = sum(d.get('valor', 0) for d in despesas_mes)
    
    # Por enquanto, receitas fixas (pode ser expandido depois)
    total_receitas = 0.0
    
    return JSONResponse({
        "total_despesas": total_despesas,
        "total_receitas": total_receitas,
        "saldo": total_receitas - total_despesas,
        "mes": mes,
        "por_categoria": {}
    })
