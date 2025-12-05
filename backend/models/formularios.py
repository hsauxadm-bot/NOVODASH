from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class RevisaoHistorico(BaseModel):
    numero_revisao: str
    data_revisao: str
    responsavel: str
    descricao_mudanca: str
    aprovado_por: Optional[str] = None

class HeaderConfig(BaseModel):
    mostrar_logo: bool = True
    titulo_documento: str = "INSTRUÇÃO DE TRABALHO"
    mostrar_numero: bool = True
    mostrar_revisao: bool = True
    mostrar_data: bool = True
    mostrar_paginacao: bool = True
    cor_borda: str = "#000000"
    fonte_titulo: str = "Helvetica-Bold"
    tamanho_fonte_titulo: int = 14

class SecaoFormulario(BaseModel):
    titulo: str
    campos: List[dict] = Field(default_factory=list)
    ordem: int = 0

class TemplateFormulario(BaseModel):
    id: str
    codigo: str
    nome: str
    tipo: str
    revisao_atual: str = "00"
    logo_url: Optional[str] = None
    status: str = "ativo"
    header_config: HeaderConfig = Field(default_factory=HeaderConfig)
    conteudo_secoes: List[SecaoFormulario] = Field(default_factory=list)
    historico_revisoes: List[RevisaoHistorico] = Field(default_factory=list)
    created_at: str
    updated_at: str
    created_by: Optional[str] = None
    descricao: Optional[str] = None
    arquivo_original_url: Optional[str] = None

class TemplateFormularioCreate(BaseModel):
    codigo: str
    nome: str
    tipo: str
    revisao_atual: str = "00"
    status: str = "ativo"
    header_config: Optional[HeaderConfig] = None
    descricao: Optional[str] = None

class TemplateFormularioUpdate(BaseModel):
    codigo: Optional[str] = None
    nome: Optional[str] = None
    tipo: Optional[str] = None
    revisao_atual: Optional[str] = None
    logo_url: Optional[str] = None
    status: Optional[str] = None
    header_config: Optional[HeaderConfig] = None
    conteudo_secoes: Optional[List[SecaoFormulario]] = None
    descricao: Optional[str] = None

class NovaRevisao(BaseModel):
    numero_revisao: str
    responsavel: str
    descricao_mudanca: str
    aprovado_por: Optional[str] = None
