"""
Router para rastreamento e comunicação de equipes
"""
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends
from typing import List, Dict
from datetime import datetime, timezone, timedelta
from uuid import uuid4
import json

from models.rastreamento import (
    Dispositivo, DispositivoCreate,
    Localizacao, LocalizacaoCreate,
    Mensagem, MensagemCreate,
    Notificacao, NotificacaoCreate,
    StatusEquipe
)
from dependencies import require_auth
from config import db

router = APIRouter(prefix="/api/rastreamento", tags=["Rastreamento"])

# Gerenciador de conexões WebSocket
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
    
    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]
    
    async def send_personal_message(self, message: dict, client_id: str):
        if client_id in self.active_connections:
            try:
                await self.active_connections[client_id].send_json(message)
            except:
                self.disconnect(client_id)
    
    async def broadcast(self, message: dict, exclude: str = None):
        dead_connections = []
        for client_id, connection in self.active_connections.items():
            if client_id != exclude:
                try:
                    await connection.send_json(message)
                except:
                    dead_connections.append(client_id)
        
        for client_id in dead_connections:
            self.disconnect(client_id)

manager = ConnectionManager()

# ==========================================
# ENDPOINTS PÚBLICOS PARA EQUIPES (SEM AUTH)
# ==========================================

@router.post("/equipe/dispositivo", response_model=Dispositivo)
async def cadastrar_dispositivo_equipe(dispositivo: DispositivoCreate):
    """Cadastra dispositivo de uma equipe (endpoint público)"""
    
    # Verificar se equipe existe
    equipe = await db.equipes.find_one({"id": dispositivo.equipe_id}, {"_id": 0})
    if not equipe:
        raise HTTPException(status_code=404, detail="Equipe não encontrada")
    
    # Verificar se já existe dispositivo para essa equipe
    existe = await db.dispositivos.find_one(
        {"equipe_id": dispositivo.equipe_id},
        {"_id": 0}  # Excluir _id para evitar erro de serialização
    )
    if existe:
        # Retornar o existente
        return existe
    
    now = datetime.now(timezone.utc).isoformat()
    
    novo_dispositivo = {
        "id": str(uuid4()),
        **dispositivo.dict(),
        "status": "ativo",
        "ultima_conexao": None,
        "bateria": None,
        "versao_app": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.dispositivos.insert_one(novo_dispositivo)
    
    return novo_dispositivo

@router.get("/equipe/dispositivo/{equipe_id}")
async def obter_dispositivo_equipe(equipe_id: str):
    """Obtém dispositivo de uma equipe (endpoint público)"""
    
    dispositivo = await db.dispositivos.find_one(
        {"equipe_id": equipe_id},
        {"_id": 0}
    )
    
    if not dispositivo:
        raise HTTPException(status_code=404, detail="Dispositivo não encontrado")
    
    return dispositivo

@router.post("/equipe/localizacao")
async def registrar_localizacao_equipe(localizacao: LocalizacaoCreate):
    """Registra localização de equipe (endpoint público)"""
    
    # Buscar dispositivo
    dispositivo = await db.dispositivos.find_one(
        {"id": localizacao.dispositivo_id},
        {"_id": 0}
    )
    
    if not dispositivo:
        raise HTTPException(status_code=404, detail="Dispositivo não encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    nova_localizacao = {
        "id": str(uuid4()),
        "equipe_id": dispositivo["equipe_id"],
        **localizacao.dict(),
        "timestamp": now,
        "created_at": now
    }
    
    await db.localizacoes.insert_one(nova_localizacao)
    
    # Atualizar última conexão do dispositivo
    await db.dispositivos.update_one(
        {"id": localizacao.dispositivo_id},
        {"$set": {"ultima_conexao": now}}
    )
    
    # Enviar atualização via WebSocket para dashboard
    await manager.broadcast({
        "tipo": "localizacao",
        "equipe_id": dispositivo["equipe_id"],
        "latitude": localizacao.latitude,
        "longitude": localizacao.longitude,
        "timestamp": now
    })
    
    # Remover _id antes de retornar
    nova_localizacao.pop('_id', None)
    return nova_localizacao

@router.put("/equipe/dispositivo/{dispositivo_id}/status")
async def atualizar_status_dispositivo_equipe(
    dispositivo_id: str,
    status: str,
    bateria: int = None
):
    """Atualiza status do dispositivo de equipe (endpoint público)"""
    
    update_data = {
        "status": status,
        "ultima_conexao": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if bateria is not None:
        update_data["bateria"] = bateria
    
    result = await db.dispositivos.update_one(
        {"id": dispositivo_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Dispositivo não encontrado")
    
    return {"message": "Status atualizado"}

@router.post("/equipe/mensagem")
async def enviar_mensagem_equipe(mensagem: MensagemCreate):
    """Envia mensagem de equipe (endpoint público)"""
    
    now = datetime.now(timezone.utc).isoformat()
    
    nova_mensagem = {
        "id": str(uuid4()),
        **mensagem.dict(),
        "lida": False,
        "lida_em": None,
        "timestamp": now,
        "created_at": now
    }
    
    await db.mensagens.insert_one(nova_mensagem)
    
    # Enviar via WebSocket se destinatário estiver online
    destinatario_ws_id = f"{mensagem.destinatario_tipo}_{mensagem.destinatario_id}"
    await manager.send_personal_message({
        "tipo": "mensagem",
        "mensagem": nova_mensagem
    }, destinatario_ws_id)
    
    return nova_mensagem

@router.get("/equipe/mensagens/{equipe_id}")
async def obter_mensagens_equipe(equipe_id: str, limite: int = 50):
    """Obtém mensagens de uma equipe (endpoint público)"""
    
    mensagens = await db.mensagens.find(
        {
            "$or": [
                {"remetente_id": equipe_id, "remetente_tipo": "equipe"},
                {"destinatario_id": equipe_id, "destinatario_tipo": "equipe"}
            ]
        },
        {"_id": 0},
        sort=[("timestamp", -1)],
        limit=limite
    ).to_list(limite)
    
    return list(reversed(mensagens))

# ==========================================
# DISPOSITIVOS (COM AUTENTICAÇÃO)
# ==========================================

@router.get("/dispositivos", response_model=List[Dispositivo])
async def listar_dispositivos(user = Depends(require_auth)):
    """Lista todos os dispositivos cadastrados"""
    dispositivos = await db.dispositivos.find({}, {"_id": 0}).to_list(1000)
    return dispositivos

@router.post("/dispositivos", response_model=Dispositivo)
async def cadastrar_dispositivo(
    dispositivo: DispositivoCreate,
    user = Depends(require_auth)
):
    """Cadastra um novo dispositivo para uma equipe"""
    
    # Verificar se equipe existe
    equipe = await db.equipes.find_one({"id": dispositivo.equipe_id}, {"_id": 0})
    if not equipe:
        raise HTTPException(status_code=404, detail="Equipe não encontrada")
    
    # Verificar se já existe dispositivo para essa equipe
    existe = await db.dispositivos.find_one({"equipe_id": dispositivo.equipe_id})
    if existe:
        raise HTTPException(status_code=400, detail="Equipe já possui dispositivo cadastrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    novo_dispositivo = {
        "id": str(uuid4()),
        **dispositivo.dict(),
        "status": "ativo",
        "ultima_conexao": None,
        "bateria": None,
        "versao_app": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.dispositivos.insert_one(novo_dispositivo)
    
    return novo_dispositivo

@router.put("/dispositivos/{dispositivo_id}/status")
async def atualizar_status_dispositivo(
    dispositivo_id: str,
    status: str,
    bateria: int = None,
    user = Depends(require_auth)
):
    """Atualiza status do dispositivo (chamado pelo app mobile)"""
    
    update_data = {
        "status": status,
        "ultima_conexao": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if bateria is not None:
        update_data["bateria"] = bateria
    
    result = await db.dispositivos.update_one(
        {"id": dispositivo_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Dispositivo não encontrado")
    
    return {"message": "Status atualizado"}

# ==========================================
# LOCALIZAÇÃO
# ==========================================

@router.post("/localizacao", response_model=Localizacao)
async def registrar_localizacao(
    localizacao: LocalizacaoCreate,
    user = Depends(require_auth)
):
    """Registra localização GPS do dispositivo (chamado pelo app mobile)"""
    
    # Buscar dispositivo
    dispositivo = await db.dispositivos.find_one(
        {"id": localizacao.dispositivo_id},
        {"_id": 0}
    )
    
    if not dispositivo:
        raise HTTPException(status_code=404, detail="Dispositivo não encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    nova_localizacao = {
        "id": str(uuid4()),
        "equipe_id": dispositivo["equipe_id"],
        **localizacao.dict(),
        "timestamp": now,
        "created_at": now
    }
    
    await db.localizacoes.insert_one(nova_localizacao)
    
    # Atualizar última conexão do dispositivo
    await db.dispositivos.update_one(
        {"id": localizacao.dispositivo_id},
        {"$set": {"ultima_conexao": now}}
    )
    
    # Enviar atualização via WebSocket para dashboard
    await manager.broadcast({
        "tipo": "localizacao",
        "equipe_id": dispositivo["equipe_id"],
        "latitude": localizacao.latitude,
        "longitude": localizacao.longitude,
        "timestamp": now
    })
    
    # Remover _id antes de retornar
    nova_localizacao.pop('_id', None)
    return nova_localizacao

@router.get("/localizacao/equipe/{equipe_id}/ultima")
async def obter_ultima_localizacao(
    equipe_id: str,
    user = Depends(require_auth)
):
    """Obtém última localização de uma equipe"""
    
    localizacao = await db.localizacoes.find_one(
        {"equipe_id": equipe_id},
        {"_id": 0},
        sort=[("timestamp", -1)]
    )
    
    if not localizacao:
        raise HTTPException(status_code=404, detail="Nenhuma localização encontrada")
    
    return localizacao

@router.get("/localizacao/equipe/{equipe_id}/historico")
async def obter_historico_localizacao(
    equipe_id: str,
    horas: int = 24,
    user = Depends(require_auth)
):
    """Obtém histórico de localização de uma equipe"""
    
    data_limite = (datetime.now(timezone.utc) - timedelta(hours=horas)).isoformat()
    
    localizacoes = await db.localizacoes.find(
        {
            "equipe_id": equipe_id,
            "timestamp": {"$gte": data_limite}
        },
        {"_id": 0},
        sort=[("timestamp", 1)]
    ).to_list(10000)
    
    return localizacoes

# ==========================================
# MENSAGENS P2P
# ==========================================

@router.post("/mensagens", response_model=Mensagem)
async def enviar_mensagem(
    mensagem: MensagemCreate,
    user = Depends(require_auth)
):
    """Envia mensagem P2P entre central e equipe"""
    
    now = datetime.now(timezone.utc).isoformat()
    
    nova_mensagem = {
        "id": str(uuid4()),
        **mensagem.dict(),
        "lida": False,
        "lida_em": None,
        "timestamp": now,
        "created_at": now
    }
    
    await db.mensagens.insert_one(nova_mensagem)
    
    # Enviar via WebSocket se destinatário estiver online
    destinatario_ws_id = f"{mensagem.destinatario_tipo}_{mensagem.destinatario_id}"
    await manager.send_personal_message({
        "tipo": "mensagem",
        "mensagem": nova_mensagem
    }, destinatario_ws_id)
    
    return nova_mensagem

@router.get("/mensagens/conversa")
async def obter_mensagens_conversa(
    equipe_id: str,
    limite: int = 50,
    user = Depends(require_auth)
):
    """Obtém mensagens de uma conversa com equipe"""
    
    mensagens = await db.mensagens.find(
        {
            "$or": [
                {"remetente_id": equipe_id, "remetente_tipo": "equipe"},
                {"destinatario_id": equipe_id, "destinatario_tipo": "equipe"}
            ]
        },
        {"_id": 0},
        sort=[("timestamp", -1)],
        limit=limite
    ).to_list(limite)
    
    return list(reversed(mensagens))

@router.put("/mensagens/{mensagem_id}/lida")
async def marcar_mensagem_lida(
    mensagem_id: str,
    user = Depends(require_auth)
):
    """Marca mensagem como lida"""
    
    result = await db.mensagens.update_one(
        {"id": mensagem_id},
        {"$set": {
            "lida": True,
            "lida_em": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Mensagem não encontrada")
    
    return {"message": "Mensagem marcada como lida"}

# ==========================================
# STATUS DAS EQUIPES
# ==========================================

@router.get("/status/equipes", response_model=List[StatusEquipe])
async def obter_status_equipes(user = Depends(require_auth)):
    """Obtém status em tempo real de todas as equipes ativas"""
    
    # Filtrar apenas equipes ativas (criadas pela interface de gestão)
    equipes = await db.equipes.find({"ativa": True}, {"_id": 0}).to_list(1000)
    status_list = []
    
    for equipe in equipes:
        # Buscar dispositivo
        dispositivo = await db.dispositivos.find_one(
            {"equipe_id": equipe["id"]},
            {"_id": 0}
        )
        
        # Buscar última localização
        ultima_loc = await db.localizacoes.find_one(
            {"equipe_id": equipe["id"]},
            {"_id": 0},
            sort=[("timestamp", -1)]
        )
        
        # Verificar se está online (última conexão nos últimos 5 minutos)
        online = False
        if dispositivo and dispositivo.get("ultima_conexao"):
            ultima_conexao = datetime.fromisoformat(dispositivo["ultima_conexao"])
            online = (datetime.now(timezone.utc) - ultima_conexao).seconds < 300
        
        # Contar mensagens não lidas
        msgs_nao_lidas = await db.mensagens.count_documents({
            "destinatario_id": equipe["id"],
            "destinatario_tipo": "equipe",
            "lida": False
        })
        
        # Gerar nome da equipe com prioridade: nome > código > membros > técnicos > email
        equipe_nome = equipe.get("nome")
        
        if not equipe_nome:
            # Tentar usar código
            codigo = equipe.get("codigo")
            if codigo:
                equipe_nome = f"Equipe {codigo}"
            else:
                # Tentar usar nomes dos membros (estrutura nova)
                membros = equipe.get("membros", [])
                if membros:
                    nomes_membros = [m.get("nome", "") for m in membros if m.get("nome")]
                    if nomes_membros:
                        equipe_nome = f"Equipe {', '.join(nomes_membros[:2])}"
                
                # Se não tem membros, tentar técnicos (estrutura antiga)
                if not equipe_nome:
                    tecnicos = equipe.get("tecnicos", [])
                    if tecnicos:
                        nomes_tecnicos = [t.get("nome", "") for t in tecnicos if t.get("nome")]
                        if nomes_tecnicos:
                            equipe_nome = f"Equipe {', '.join(nomes_tecnicos[:2])}"
                
                # Último fallback: email ou "Sem nome"
                if not equipe_nome:
                    equipe_nome = equipe.get("email", "Equipe sem nome")
        
        status_list.append({
            "equipe_id": equipe["id"],
            "equipe_nome": equipe_nome,
            "online": online,
            "ultima_localizacao": ultima_loc,
            "ultima_atualizacao": dispositivo.get("ultima_conexao") if dispositivo else None,
            "bateria": dispositivo.get("bateria") if dispositivo else None,
            "mensagens_nao_lidas": msgs_nao_lidas
        })
    
    return status_list

# ==========================================
# WEBSOCKET
# ==========================================

@router.websocket("/ws/{client_type}/{client_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    client_type: str,
    client_id: str
):
    """
    WebSocket para comunicação em tempo real
    client_type: central, equipe
    client_id: ID do usuário ou equipe
    """
    ws_id = f"{client_type}_{client_id}"
    await manager.connect(websocket, ws_id)
    
    try:
        while True:
            data = await websocket.receive_json()
            
            # Processar diferentes tipos de mensagens
            if data.get("tipo") == "ping":
                await websocket.send_json({"tipo": "pong"})
            
            elif data.get("tipo") == "localizacao":
                # Broadcast da localização para dashboards
                await manager.broadcast({
                    "tipo": "localizacao",
                    "equipe_id": client_id,
                    **data
                }, exclude=ws_id)
            
            elif data.get("tipo") == "mensagem":
                # Enviar mensagem para destinatário específico
                dest_id = f"{data['destinatario_tipo']}_{data['destinatario_id']}"
                await manager.send_personal_message(data, dest_id)
    
    except WebSocketDisconnect:
        manager.disconnect(ws_id)
