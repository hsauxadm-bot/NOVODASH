"""
Router para Notificações
"""
from fastapi import APIRouter, Depends, HTTPException
from typing import List
from datetime import datetime, timezone

from config import db
from dependencies import require_auth, User

router = APIRouter(prefix="/api/notificacoes", tags=["Notificações"])


@router.get("")
async def listar_notificacoes(
    user: User = Depends(require_auth),
    apenas_nao_lidas: bool = False
):
    """Listar notificações do usuário"""
    
    query = {}
    
    # Filtrar notificações do usuário
    # Notificações podem ser direcionadas por:
    # 1. destinatario_id = user.id (direto para o usuário)
    # 2. destinatario_tipo = "role" e destinatario_id = user.role (para toda a role)
    # 3. destinatario_tipo = "equipe" e destinatario_id = equipe_id (para equipe do técnico)
    
    if user.role == "tecnico":
        # Buscar equipe do técnico
        equipe = await db.equipes.find_one({"email": user.email}, {"_id": 0})
        if equipe:
            query = {
                "$or": [
                    {"destinatario_id": user.id},
                    {"destinatario_tipo": "equipe", "destinatario_id": equipe["id"]},
                    {"destinatario_tipo": "role", "destinatario_id": "tecnico"}
                ]
            }
        else:
            query = {
                "$or": [
                    {"destinatario_id": user.id},
                    {"destinatario_tipo": "role", "destinatario_id": "tecnico"}
                ]
            }
    else:
        # Admin/Supervisor
        query = {
            "$or": [
                {"destinatario_id": user.id},
                {"destinatario_tipo": "role", "destinatario_id": user.role},
                {"destinatario_tipo": "role", "destinatario_id": "admin"}
            ]
        }
    
    # Filtro de não lidas
    if apenas_nao_lidas:
        query["lida"] = False
    
    notificacoes = await db.notificacoes.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    return notificacoes


@router.get("/nao-lidas/count")
async def contar_nao_lidas(user: User = Depends(require_auth)):
    """Contar notificações não lidas"""
    
    query = {"lida": False}
    
    if user.role == "tecnico":
        equipe = await db.equipes.find_one({"email": user.email}, {"_id": 0})
        if equipe:
            query["$or"] = [
                {"destinatario_id": user.id},
                {"destinatario_tipo": "equipe", "destinatario_id": equipe["id"]},
                {"destinatario_tipo": "role", "destinatario_id": "tecnico"}
            ]
        else:
            query["$or"] = [
                {"destinatario_id": user.id},
                {"destinatario_tipo": "role", "destinatario_id": "tecnico"}
            ]
    else:
        query["$or"] = [
            {"destinatario_id": user.id},
            {"destinatario_tipo": "role", "destinatario_id": user.role},
            {"destinatario_tipo": "role", "destinatario_id": "admin"}
        ]
    
    count = await db.notificacoes.count_documents(query)
    
    return {"count": count}


@router.put("/{notificacao_id}/marcar-lida")
async def marcar_como_lida(
    notificacao_id: str,
    user: User = Depends(require_auth)
):
    """Marcar notificação como lida"""
    
    notificacao = await db.notificacoes.find_one(
        {"id": notificacao_id},
        {"_id": 0}
    )
    
    if not notificacao:
        raise HTTPException(status_code=404, detail="Notificação não encontrada")
    
    # Atualizar
    await db.notificacoes.update_one(
        {"id": notificacao_id},
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Notificação marcada como lida"}


@router.put("/marcar-todas-lidas")
async def marcar_todas_lidas(user: User = Depends(require_auth)):
    """Marcar todas as notificações do usuário como lidas"""
    
    query = {}
    
    if user.role == "tecnico":
        equipe = await db.equipes.find_one({"email": user.email}, {"_id": 0})
        if equipe:
            query = {
                "$or": [
                    {"destinatario_id": user.id},
                    {"destinatario_tipo": "equipe", "destinatario_id": equipe["id"]},
                    {"destinatario_tipo": "role", "destinatario_id": "tecnico"}
                ]
            }
        else:
            query = {
                "$or": [
                    {"destinatario_id": user.id},
                    {"destinatario_tipo": "role", "destinatario_id": "tecnico"}
                ]
            }
    else:
        query = {
            "$or": [
                {"destinatario_id": user.id},
                {"destinatario_tipo": "role", "destinatario_id": user.role},
                {"destinatario_tipo": "role", "destinatario_id": "admin"}
            ]
        }
    
    result = await db.notificacoes.update_many(
        query,
        {"$set": {"lida": True, "lida_em": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": f"{result.modified_count} notificações marcadas como lidas"}
