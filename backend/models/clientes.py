"""
Modelos de clientes e ordens de serviço
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
import uuid
from .base import StatusOS, TipoServico, Prioridade, EtapaObra, Nota


class Tecnico(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str


class Cliente(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    tipo: str = "pessoa_fisica"
    cpf_cnpj: str
    email: Optional[str] = None
    telefone: str
    endereco: str
    cidade: str
    estado: str
    cep: Optional[str] = None
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class OrdemServico(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    numero_os: Optional[str] = None
    cliente_id: str
    cliente_nome: str
    tipo_servico: TipoServico
    descricao: str
    endereco_servico: str
    data_abertura: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data_prevista: Optional[str] = None
    data_conclusao: Optional[str] = None
    status: StatusOS = StatusOS.pendente
    prioridade: Prioridade = Prioridade.media
    tecnicos: List[Tecnico] = []
    valor_orcado: Optional[float] = None
    valor_final: Optional[float] = None
    materiais_utilizados: Optional[str] = None
    observacoes: Optional[str] = None
    etapas: List[EtapaObra] = []
    notas: List[Nota] = []
    veiculo_id: Optional[str] = None
    veiculo_placa: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    email: Optional[str] = None
    telefone: str
    origem: str = "site"
    status: str = "novo"
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Orcamento(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cliente_id: str
    cliente_nome: str
    tipo_servico: TipoServico
    descricao: str
    valor_mao_obra: float
    valor_materiais: float
    valor_total: float
    validade_dias: int = 30
    status: str = "pendente"
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
