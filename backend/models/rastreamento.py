"""
Modelos para sistema de rastreamento e comunicação de equipes
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class Dispositivo(BaseModel):
    """Dispositivo/Celular vinculado a uma equipe"""
    id: str
    equipe_id: str
    numero_celular: str
    imei: Optional[str] = None
    modelo: Optional[str] = None
    sistema_operacional: Optional[str] = None
    versao_app: Optional[str] = None
    status: str = "ativo"  # ativo, inativo, bloqueado
    ultima_conexao: Optional[str] = None
    bateria: Optional[int] = None
    created_at: str
    updated_at: str

class DispositivoCreate(BaseModel):
    equipe_id: str
    numero_celular: str
    imei: Optional[str] = None
    modelo: Optional[str] = None
    sistema_operacional: Optional[str] = None

class Localizacao(BaseModel):
    """Localização GPS do dispositivo"""
    id: str
    dispositivo_id: str
    equipe_id: str
    latitude: float
    longitude: float
    precisao: Optional[float] = None
    altitude: Optional[float] = None
    velocidade: Optional[float] = None
    direcao: Optional[float] = None
    timestamp: str
    created_at: str

class LocalizacaoCreate(BaseModel):
    dispositivo_id: str
    latitude: float
    longitude: float
    precisao: Optional[float] = None
    altitude: Optional[float] = None
    velocidade: Optional[float] = None
    direcao: Optional[float] = None

class Mensagem(BaseModel):
    """Mensagem P2P entre central e equipe"""
    id: str
    remetente_id: str
    remetente_tipo: str  # central, equipe
    destinatario_id: str
    destinatario_tipo: str  # central, equipe
    tipo: str  # texto, voz, imagem, localizacao
    conteudo: str
    arquivo_url: Optional[str] = None
    lida: bool = False
    lida_em: Optional[str] = None
    timestamp: str
    created_at: str

class MensagemCreate(BaseModel):
    remetente_id: str
    remetente_tipo: str
    destinatario_id: str
    destinatario_tipo: str
    tipo: str = "texto"
    conteudo: str
    arquivo_url: Optional[str] = None

class Notificacao(BaseModel):
    """Notificação para equipes"""
    id: str
    equipe_id: str
    tipo: str  # alerta, tarefa, mensagem
    titulo: str
    mensagem: str
    prioridade: str = "normal"  # baixa, normal, alta, urgente
    lida: bool = False
    lida_em: Optional[str] = None
    created_at: str

class NotificacaoCreate(BaseModel):
    equipe_id: str
    tipo: str
    titulo: str
    mensagem: str
    prioridade: str = "normal"

class StatusEquipe(BaseModel):
    """Status em tempo real da equipe"""
    equipe_id: str
    equipe_nome: str
    online: bool
    ultima_localizacao: Optional[dict] = None
    ultima_atualizacao: Optional[str] = None
    bateria: Optional[int] = None
    mensagens_nao_lidas: int = 0
