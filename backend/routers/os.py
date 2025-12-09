"""
Router para Ordem de Serviço (OS)
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from typing import List, Optional
from datetime import datetime, timezone
from uuid import uuid4
import base64

from config import db
from dependencies import require_auth, User
from models.os import (
    OrdemServicoCreate,
    OrdemServicoUpdate,
    OrdemServico,
    IniciarAtendimento,
    FinalizarOS,
    StatusOS,
    TipoServico
)
from services.email_service import (
    enviar_notificacao_nova_os,
    enviar_notificacao_os_iniciada,
    enviar_notificacao_os_finalizada
)

router = APIRouter(prefix="/api/os", tags=["Ordem de Serviço"])

# ==========================================
# CRIAR NOVA OS
# ==========================================

@router.post("", response_model=OrdemServico)
async def criar_os(
    os_data: OrdemServicoCreate,
    user: User = Depends(require_auth)
):
    """Criar nova Ordem de Serviço"""
    
    # Validar prazo não pode ser no passado
    prazo_final = os_data.prazo_final
    if prazo_final.tzinfo is None:
        prazo_final = prazo_final.replace(tzinfo=timezone.utc)
    
    if prazo_final < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Prazo final não pode ser no passado"
        )
    
    # Verificar se cliente existe
    cliente = await db.clientes.find_one({"id": os_data.cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Verificar se equipe existe
    equipe = await db.equipes.find_one({"id": os_data.equipe_id}, {"_id": 0})
    if not equipe:
        raise HTTPException(status_code=404, detail="Equipe não encontrada")
    
    # Gerar número sequencial da OS
    ultimo_numero = await db.os_counter.find_one_and_update(
        {"_id": "os_counter"},
        {"$inc": {"sequence": 1}},
        upsert=True,
        return_document=True
    )
    
    numero_os = f"OS-{datetime.now().year}-{ultimo_numero['sequence']:04d}"
    
    # Criar OS
    now = datetime.now(timezone.utc)
    nova_os = {
        "id": str(uuid4()),
        "numero_os": numero_os,
        "tipo_servico": os_data.tipo_servico.value,
        "cliente_id": os_data.cliente_id,
        "cliente_nome": cliente.get("nome", ""),
        "equipe_id": os_data.equipe_id,
        "equipe_nome": equipe.get("nome", equipe.get("email", "")),
        "prazo_final": os_data.prazo_final.isoformat(),
        "descricao": os_data.descricao,
        "observacoes": os_data.observacoes,
        "status": StatusOS.PENDENTE.value,
        "created_at": now.isoformat(),
        "iniciado_em": None,
        "finalizado_em": None,
        "observacoes_inicio": None,
        "observacoes_finalizacao": None,
        "foto_comprovacao": None,
        "materiais_utilizados": [],
        "anexos": os_data.anexos or [],
        "criado_por": user.id,
        "atendido_por": None
    }
    
    await db.ordens_servico.insert_one(nova_os)
    
    # Criar notificação para a equipe
    await criar_notificacao(
        tipo="nova_os",
        destinatario_id=os_data.equipe_id,
        destinatario_tipo="equipe",
        titulo=f"Nova OS: {numero_os}",
        mensagem=f"Uma nova OS foi atribuída: {os_data.tipo_servico.value}",
        os_id=nova_os["id"]
    )
    
    # Enviar email para a equipe
    try:
        prazo_formatado = datetime.fromisoformat(nova_os["prazo_final"]).strftime("%d/%m/%Y %H:%M")
        enviar_notificacao_nova_os(
            email_equipe=equipe.get("email", ""),
            numero_os=numero_os,
            tipo_servico=os_data.tipo_servico.value,
            cliente_nome=cliente.get("nome", ""),
            prazo_final=prazo_formatado,
            descricao=os_data.descricao or ""
        )
    except Exception as e:
        print(f"Erro ao enviar email: {e}")
    
    return nova_os

# ==========================================
# LISTAR OS
# ==========================================

@router.get("", response_model=List[OrdemServico])
async def listar_os(
    status: Optional[str] = None,
    equipe_id: Optional[str] = None,
    cliente_id: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar todas as OS (admin) ou minhas OS (técnico)"""
    
    query = {}
    
    # Se for técnico, filtrar apenas OS da sua equipe
    if user.role == "tecnico":
        # Buscar equipe do técnico
        equipe = await db.equipes.find_one(
            {"email": user.email},
            {"_id": 0}
        )
        if equipe:
            query["equipe_id"] = equipe["id"]
        else:
            return []  # Técnico sem equipe não vê OS
    
    # Filtros opcionais
    if status:
        query["status"] = status
    if equipe_id:
        query["equipe_id"] = equipe_id
    if cliente_id:
        query["cliente_id"] = cliente_id
    
    os_list = await db.ordens_servico.find(
        query,
        {"_id": 0},
        sort=[("created_at", -1)]
    ).to_list(1000)
    
    return os_list

# ==========================================
# BUSCAR OS POR ID
# ==========================================

@router.get("/{os_id}", response_model=OrdemServico)
async def buscar_os(
    os_id: str,
    user: User = Depends(require_auth)
):
    """Buscar OS por ID"""
    
    os = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    
    if not os:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    
    # Se for técnico, verificar se a OS pertence à sua equipe
    if user.role == "tecnico":
        equipe = await db.equipes.find_one({"email": user.email}, {"_id": 0})
        if not equipe or os["equipe_id"] != equipe["id"]:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    return os

# ==========================================
# ATUALIZAR OS
# ==========================================

@router.put("/{os_id}", response_model=OrdemServico)
async def atualizar_os(
    os_id: str,
    os_update: OrdemServicoUpdate,
    user: User = Depends(require_auth)
):
    """Atualizar OS (apenas admin)"""
    
    if user.role not in ["admin", "supervisor"]:
        raise HTTPException(status_code=403, detail="Acesso negado")
    
    os = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    if not os:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    
    # Preparar dados de atualização
    update_data = {}
    
    if os_update.tipo_servico:
        update_data["tipo_servico"] = os_update.tipo_servico.value
    if os_update.cliente_id:
        cliente = await db.clientes.find_one({"id": os_update.cliente_id}, {"_id": 0})
        if cliente:
            update_data["cliente_id"] = os_update.cliente_id
            update_data["cliente_nome"] = cliente.get("nome", "")
    if os_update.equipe_id:
        equipe = await db.equipes.find_one({"id": os_update.equipe_id}, {"_id": 0})
        if equipe:
            update_data["equipe_id"] = os_update.equipe_id
            update_data["equipe_nome"] = equipe.get("nome", equipe.get("email", ""))
    if os_update.prazo_final:
        update_data["prazo_final"] = os_update.prazo_final.isoformat()
    if os_update.descricao is not None:
        update_data["descricao"] = os_update.descricao
    if os_update.observacoes is not None:
        update_data["observacoes"] = os_update.observacoes
    if os_update.status:
        update_data["status"] = os_update.status.value
    
    if update_data:
        await db.ordens_servico.update_one(
            {"id": os_id},
            {"$set": update_data}
        )
    
    # Buscar OS atualizada
    os_atualizada = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    return os_atualizada

# ==========================================
# INICIAR ATENDIMENTO
# ==========================================

@router.post("/{os_id}/iniciar")
async def iniciar_atendimento(
    os_id: str,
    dados: IniciarAtendimento,
    user: User = Depends(require_auth)
):
    """Iniciar atendimento de uma OS"""
    
    os = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    
    if not os:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    
    if os["status"] != StatusOS.PENDENTE.value:
        raise HTTPException(
            status_code=400,
            detail="OS já foi iniciada ou finalizada"
        )
    
    # Verificar se usuário pertence à equipe da OS
    if user.role == "tecnico":
        equipe = await db.equipes.find_one({"email": user.email}, {"_id": 0})
        if not equipe or os["equipe_id"] != equipe["id"]:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Atualizar OS
    now = datetime.now(timezone.utc)
    await db.ordens_servico.update_one(
        {"id": os_id},
        {"$set": {
            "status": StatusOS.EM_ATENDIMENTO.value,
            "iniciado_em": now.isoformat(),
            "observacoes_inicio": dados.observacoes_inicio,
            "atendido_por": user.id
        }}
    )
    
    # Criar notificação para gestores
    await criar_notificacao(
        tipo="os_iniciada",
        destinatario_id="admin",
        destinatario_tipo="role",
        titulo=f"OS {os['numero_os']} iniciada",
        mensagem=f"A equipe iniciou o atendimento da OS {os['numero_os']}",
        os_id=os_id
    )
    
    # Enviar email para gestores
    try:
        gestores = await db.users.find({"role": {"$in": ["admin", "supervisor"]}}, {"_id": 0}).to_list(100)
        emails_gestores = [g.get("email") for g in gestores if g.get("email")]
        
        if emails_gestores:
            enviar_notificacao_os_iniciada(
                emails_gestores=emails_gestores,
                numero_os=os['numero_os'],
                equipe_nome=os.get('equipe_nome', ''),
                cliente_nome=os.get('cliente_nome', '')
            )
    except Exception as e:
        print(f"Erro ao enviar email: {e}")
    
    return {"message": "Atendimento iniciado com sucesso", "os_id": os_id}

# ==========================================
# FINALIZAR OS
# ==========================================

@router.post("/{os_id}/finalizar")
async def finalizar_os(
    os_id: str,
    dados: FinalizarOS,
    user: User = Depends(require_auth)
):
    """Finalizar OS com foto de comprovação"""
    
    os = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    
    if not os:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    
    if os["status"] not in [StatusOS.PENDENTE.value, StatusOS.EM_ATENDIMENTO.value]:
        raise HTTPException(
            status_code=400,
            detail="OS já foi finalizada ou cancelada"
        )
    
    # Verificar se usuário pertence à equipe da OS
    if user.role == "tecnico":
        equipe = await db.equipes.find_one({"email": user.email}, {"_id": 0})
        if not equipe or os["equipe_id"] != equipe["id"]:
            raise HTTPException(status_code=403, detail="Acesso negado")
    
    # Validar foto de comprovação
    if not dados.foto_comprovacao:
        raise HTTPException(
            status_code=400,
            detail="Foto de comprovação é obrigatória"
        )
    
    # Atualizar OS
    now = datetime.now(timezone.utc)
    await db.ordens_servico.update_one(
        {"id": os_id},
        {"$set": {
            "status": StatusOS.FINALIZADA.value,
            "finalizado_em": now.isoformat(),
            "foto_comprovacao": dados.foto_comprovacao,
            "observacoes_finalizacao": dados.observacoes_finalizacao,
            "materiais_utilizados": dados.materiais_utilizados or []
        }}
    )
    
    # Criar notificação para gestores
    await criar_notificacao(
        tipo="os_finalizada",
        destinatario_id="admin",
        destinatario_tipo="role",
        titulo=f"OS {os['numero_os']} finalizada",
        mensagem=f"A equipe finalizou a OS {os['numero_os']}",
        os_id=os_id
    )
    
    # Enviar email para gestores
    try:
        gestores = await db.users.find({"role": {"$in": ["admin", "supervisor"]}}, {"_id": 0}).to_list(100)
        emails_gestores = [g.get("email") for g in gestores if g.get("email")]
        
        if emails_gestores:
            enviar_notificacao_os_finalizada(
                emails_gestores=emails_gestores,
                numero_os=os['numero_os'],
                equipe_nome=os.get('equipe_nome', ''),
                cliente_nome=os.get('cliente_nome', '')
            )
    except Exception as e:
        print(f"Erro ao enviar email: {e}")
    
    # Se for OS tipo NI (Nova Instalação), atualizar fase do cliente
    if os["tipo_servico"] == TipoServico.NI.value:
        await atualizar_fase_cliente_ni(os["cliente_id"])
    
    return {"message": "OS finalizada com sucesso", "os_id": os_id}

# ==========================================
# UPLOAD DE FOTO
# ==========================================

@router.post("/upload-foto")
async def upload_foto(
    file: UploadFile = File(...),
    user: User = Depends(require_auth)
):
    """Upload de foto para OS"""
    
    # Validar tipo de arquivo
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Apenas imagens são permitidas"
        )
    
    # Ler arquivo
    contents = await file.read()
    
    # Converter para base64
    foto_base64 = base64.b64encode(contents).decode('utf-8')
    foto_url = f"data:{file.content_type};base64,{foto_base64}"
    
    return {"foto_url": foto_url}

# ==========================================
# ESTATÍSTICAS
# ==========================================

@router.get("/estatisticas/dashboard")
async def estatisticas_dashboard(user: User = Depends(require_auth)):
    """Estatísticas para dashboard"""
    
    # Contar OS por status
    total_pendentes = await db.ordens_servico.count_documents(
        {"status": StatusOS.PENDENTE.value}
    )
    
    total_em_atendimento = await db.ordens_servico.count_documents(
        {"status": StatusOS.EM_ATENDIMENTO.value}
    )
    
    total_finalizadas = await db.ordens_servico.count_documents(
        {"status": StatusOS.FINALIZADA.value}
    )
    
    # Contar OS por tipo
    total_ni = await db.ordens_servico.count_documents(
        {"tipo_servico": TipoServico.NI.value, "status": StatusOS.FINALIZADA.value}
    )
    
    # OS atrasadas
    now = datetime.now(timezone.utc).isoformat()
    total_atrasadas = await db.ordens_servico.count_documents({
        "prazo_final": {"$lt": now},
        "status": {"$in": [StatusOS.PENDENTE.value, StatusOS.EM_ATENDIMENTO.value]}
    })
    
    return {
        "total_pendentes": total_pendentes,
        "total_em_atendimento": total_em_atendimento,
        "total_finalizadas": total_finalizadas,
        "total_ni_concluidas": total_ni,
        "total_atrasadas": total_atrasadas
    }

# ==========================================
# FUNÇÕES AUXILIARES
# ==========================================

async def criar_notificacao(
    tipo: str,
    destinatario_id: str,
    destinatario_tipo: str,
    titulo: str,
    mensagem: str,
    os_id: str
):
    """Criar notificação no sistema"""
    
    notificacao = {
        "id": str(uuid4()),
        "tipo": tipo,
        "destinatario_id": destinatario_id,
        "destinatario_tipo": destinatario_tipo,
        "titulo": titulo,
        "mensagem": mensagem,
        "os_id": os_id,
        "lida": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.notificacoes.insert_one(notificacao)

async def atualizar_fase_cliente_ni(cliente_id: str):
    """Atualizar fase do cliente quando OS tipo NI é finalizada"""
    
    # Buscar cliente
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    
    if not cliente:
        return
    
    # Atualizar fase "Montagem" ou equivalente
    # Assumindo que o cliente tem um campo "fases" ou "etapas"
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": {
            "fase_montagem": "Executada",
            "fase_montagem_data": datetime.now(timezone.utc).isoformat()
        }}
    )
