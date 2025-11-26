"""
Modelos de Recursos Humanos
"""
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List
from datetime import datetime, timezone
import uuid


class CargoRH(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    descricao: Optional[str] = None
    salario_base: float
    beneficios: Optional[str] = None
    requisitos: Optional[str] = None
    ativo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class FuncionarioRH(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome_completo: str
    cpf: str
    rg: Optional[str] = None
    data_nascimento: str
    email: Optional[EmailStr] = None
    telefone: str
    endereco: Optional[str] = None
    cargo_id: str
    cargo_nome: str
    data_admissao: str
    data_demissao: Optional[str] = None
    salario: float
    status: str = "ativo"
    departamento: Optional[str] = None
    observacoes: Optional[str] = None
    documentos_urls: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
