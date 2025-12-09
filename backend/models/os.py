"""
Modelos para Ordem de Serviço (OS)
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class TipoServico(str, Enum):
    """Tipos de serviço disponíveis"""
    NI = "NI - Nova Instalação"
    MP = "MP - Manutenção Preventiva"
    MC = "MC - Manutenção Corretiva"
    VT = "VT - Visita Técnica"
    IE = "IE - Instalação de Equipamentos"

class StatusOS(str, Enum):
    """Status possíveis da OS"""
    PENDENTE = "Pendente"
    EM_ATENDIMENTO = "Em Atendimento"
    FINALIZADA = "Finalizada"
    CANCELADA = "Cancelada"

class OrdemServicoCreate(BaseModel):
    """Modelo para criar nova OS"""
    tipo_servico: TipoServico
    cliente_id: str
    equipe_id: str
    prazo_final: datetime
    descricao: Optional[str] = None
    observacoes: Optional[str] = None
    anexos: Optional[List[str]] = []

class OrdemServicoUpdate(BaseModel):
    """Modelo para atualizar OS"""
    tipo_servico: Optional[TipoServico] = None
    cliente_id: Optional[str] = None
    equipe_id: Optional[str] = None
    prazo_final: Optional[datetime] = None
    descricao: Optional[str] = None
    observacoes: Optional[str] = None
    status: Optional[StatusOS] = None

class IniciarAtendimento(BaseModel):
    """Modelo para iniciar atendimento"""
    observacoes_inicio: Optional[str] = None

class FinalizarOS(BaseModel):
    """Modelo para finalizar OS"""
    foto_comprovacao: str  # URL ou base64 da foto
    observacoes_finalizacao: Optional[str] = None
    materiais_utilizados: Optional[List[dict]] = []

class OrdemServico(BaseModel):
    """Modelo completo da OS"""
    id: str
    numero_os: str  # Número sequencial da OS (ex: OS-2024-001)
    tipo_servico: TipoServico
    cliente_id: str
    cliente_nome: Optional[str] = None
    equipe_id: str
    equipe_nome: Optional[str] = None
    prazo_final: datetime
    descricao: Optional[str] = None
    observacoes: Optional[str] = None
    status: StatusOS = StatusOS.PENDENTE
    
    # Timestamps
    created_at: datetime
    iniciado_em: Optional[datetime] = None
    finalizado_em: Optional[datetime] = None
    
    # Dados de atendimento
    observacoes_inicio: Optional[str] = None
    observacoes_finalizacao: Optional[str] = None
    foto_comprovacao: Optional[str] = None
    materiais_utilizados: Optional[List[dict]] = []
    
    # Anexos
    anexos: Optional[List[str]] = []
    
    # Auditoria
    criado_por: str
    atendido_por: Optional[str] = None
