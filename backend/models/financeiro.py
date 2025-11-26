"""
Modelos financeiros e despesas
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid
from .base import TipoDespesa, StatusDespesa


class DespesaCampo(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tecnico_id: str
    tecnico_nome: str
    os_id: Optional[str] = None
    tipo: TipoDespesa
    valor: float
    descricao: str
    data: datetime
    forma_pagamento: str = "Dinheiro"
    comprovante_url: Optional[str] = None
    comprovante_base64: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    equipe_id: Optional[str] = None
    equipe_nome: Optional[str] = None
    quantidade_tecnicos: Optional[int] = 1
    usuario_id: Optional[str] = None
    usuario_nome: Optional[str] = None
    status: StatusDespesa = StatusDespesa.pendente
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AprovacaoDespesa(BaseModel):
    status: StatusDespesa


class Equipe(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    codigo: Optional[str] = None
    email: Optional[str] = None
    senha: Optional[str] = None
    telefone: Optional[str] = None
    veiculo_id: Optional[str] = None
    veiculo_placa: Optional[str] = None
    quantidade_tecnicos: Optional[int] = 2
    lider_id: Optional[str] = None
    lider_nome: Optional[str] = None
    membros: list = []
    ativa: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
