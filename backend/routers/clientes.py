"""
Router de clientes e ordens de servico
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from datetime import datetime, timezone

from config import db
from models.clientes import Cliente, OrdemServico, Lead, Orcamento
from models.auth import User
from models.base import UserRole
from dependencies import require_auth, require_role

router = APIRouter(prefix="", tags=["clientes"])


@router.get("/clientes")
async def listar_clientes(user: User = Depends(require_auth)):
    """Listar clientes"""
    clientes = await db.clientes.find({}, {"_id": 0}).to_list(1000)
    return clientes


@router.post("/clientes")
async def criar_cliente(cliente: Cliente, user: User = Depends(require_role([UserRole.admin, UserRole.vendas]))):
    """Cadastrar cliente"""
    cliente_dict = cliente.model_dump()
    cliente_dict['created_at'] = cliente_dict['created_at'].isoformat()
    await db.clientes.insert_one(cliente_dict)
    return {"success": True, "id": cliente_dict['id']}


@router.get("/clientes/{cliente_id}")
async def get_cliente(cliente_id: str, user: User = Depends(require_auth)):
    """Obter detalhes do cliente"""
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente nao encontrado")
    return cliente


@router.put("/clientes/{cliente_id}")
async def atualizar_cliente(cliente_id: str, cliente: dict, user: User = Depends(require_role([UserRole.admin, UserRole.vendas]))):
    """Atualizar cliente"""
    await db.clientes.update_one({"id": cliente_id}, {"$set": cliente})
    return {"success": True}


@router.get("/ordens-servico")
async def listar_ordens(status: Optional[str] = None, cliente_id: Optional[str] = None, user: User = Depends(require_auth)):
    """Listar ordens de servico"""
    query = {}
    if status:
        query["status"] = status
    if cliente_id:
        query["cliente_id"] = cliente_id
    ordens = await db.ordens_servico.find(query, {"_id": 0}).sort("data_abertura", -1).to_list(1000)
    return ordens


@router.post("/ordens-servico")
async def criar_ordem(ordem: OrdemServico, user: User = Depends(require_auth)):
    """Criar ordem de servico"""
    ordem_dict = ordem.model_dump()
    ordem_dict['data_abertura'] = ordem_dict['data_abertura'].isoformat()
    ordem_dict['created_at'] = ordem_dict['created_at'].isoformat()
    ordem_dict['updated_at'] = ordem_dict['updated_at'].isoformat()
    count = await db.ordens_servico.count_documents({})
    ordem_dict['numero_os'] = f"OS{count + 1:05d}"
    await db.ordens_servico.insert_one(ordem_dict)
    return {"success": True, "id": ordem_dict['id'], "numero_os": ordem_dict['numero_os']}


@router.get("/ordens-servico/{os_id}")
async def get_ordem(os_id: str, user: User = Depends(require_auth)):
    """Obter detalhes da OS"""
    ordem = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    if not ordem:
        raise HTTPException(status_code=404, detail="OS nao encontrada")
    return ordem


@router.put("/ordens-servico/{os_id}")
async def atualizar_ordem(os_id: str, ordem: dict, user: User = Depends(require_auth)):
    """Atualizar ordem de servico"""
    ordem['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.ordens_servico.update_one({"id": os_id}, {"$set": ordem})
    return {"success": True}


@router.get("/leads")
async def listar_leads(user: User = Depends(require_role([UserRole.admin, UserRole.vendas]))):
    """Listar leads"""
    leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return leads


@router.post("/leads")
async def criar_lead(lead: Lead):
    """Criar lead (publico)"""
    lead_dict = lead.model_dump()
    lead_dict['created_at'] = lead_dict['created_at'].isoformat()
    await db.leads.insert_one(lead_dict)
    return {"success": True, "id": lead_dict['id']}


@router.get("/orcamentos")
async def listar_orcamentos(user: User = Depends(require_role([UserRole.admin, UserRole.vendas]))):
    """Listar orcamentos"""
    orcamentos = await db.orcamentos.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return orcamentos


@router.post("/orcamentos")
async def criar_orcamento(orcamento: Orcamento, user: User = Depends(require_role([UserRole.admin, UserRole.vendas]))):
    """Criar orcamento"""
    orcamento_dict = orcamento.model_dump()
    orcamento_dict['created_at'] = orcamento_dict['created_at'].isoformat()
    await db.orcamentos.insert_one(orcamento_dict)
    return {"success": True, "id": orcamento_dict['id']}
