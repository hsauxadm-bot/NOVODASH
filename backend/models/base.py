"""
Modelos base e enums compartilhados
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
from enum import Enum
import uuid


class UserRole(str, Enum):
    admin = "admin"
    supervisor = "supervisor"
    financeiro = "financeiro"
    rh = "rh"
    vendas = "vendas"
    tecnico = "tecnico"


class StatusOS(str, Enum):
    pendente = "pendente"
    em_andamento = "em_andamento"
    concluida = "concluida"
    cancelada = "cancelada"


class TipoServico(str, Enum):
    instalacao = "instalacao"
    manutencao = "manutencao"
    reparo = "reparo"


class Prioridade(str, Enum):
    baixa = "baixa"
    media = "media"
    alta = "alta"
    urgente = "urgente"


class TipoDespesa(str, Enum):
    alimentacao = "alimentacao"
    hospedagem = "hospedagem"
    combustivel = "combustivel"
    pedagio = "pedagio"
    outros = "outros"


class StatusDespesa(str, Enum):
    pendente = "pendente"
    aprovada = "aprovada"
    rejeitada = "rejeitada"


class EtapaObra(BaseModel):
    model_config = ConfigDict(extra="ignore")
    nome: str
    data_conclusao: Optional[str] = None
    concluida: bool = False
    observacoes: Optional[str] = None
    atualizado_por: Optional[str] = None
    atualizado_por_id: Optional[str] = None
    atualizado_em: Optional[str] = None


class Nota(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    texto: str
    usuario_nome: str
    usuario_id: str
    data_hora: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
