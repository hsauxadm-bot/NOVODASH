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


class Dependente(BaseModel):
    nome: str
    parentesco: str
    data_nascimento: str

class AlteracaoSalarial(BaseModel):
    data: str
    motivo: str
    salario: float
    salario_hora: Optional[float] = None
    cargo: str

class AcidenteTrabalho(BaseModel):
    data_afastamento: str
    data_retorno: Optional[str] = None
    descricao: Optional[str] = None

class ContribuicaoSindical(BaseModel):
    periodo: str
    sindicato: str
    valor: float

class FuncionarioRH(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    
    # Dados Básicos
    nome_completo: str
    matricula: Optional[str] = None
    foto_url: Optional[str] = None
    
    # Dados Pessoais
    data_nascimento: str
    idade: Optional[int] = None
    local_nascimento: Optional[str] = None
    nacionalidade: Optional[str] = "Brasileira"
    estado_civil: Optional[str] = None
    nome_pai: Optional[str] = None
    nome_mae: Optional[str] = None
    
    # Documentação
    cpf: str
    rg: Optional[str] = None
    rg_orgao_emissor: Optional[str] = None
    rg_data_emissao: Optional[str] = None
    ctps: Optional[str] = None
    ctps_serie: Optional[str] = None
    ctps_uf: Optional[str] = None
    reservista: Optional[str] = None
    reservista_categoria: Optional[str] = None
    titulo_eleitor: Optional[str] = None
    titulo_zona: Optional[str] = None
    titulo_secao: Optional[str] = None
    
    # Características Físicas
    cor: Optional[str] = None
    altura: Optional[str] = None
    peso: Optional[str] = None
    cabelos: Optional[str] = None
    olhos: Optional[str] = None
    sinais_particulares: Optional[str] = None
    possui_deficiencia: bool = False
    tipo_deficiencia: Optional[str] = None
    
    # Endereço
    endereco_completo: Optional[str] = None
    bairro: Optional[str] = None
    cidade: Optional[str] = None
    estado: Optional[str] = None
    cep: Optional[str] = None
    
    # Contato
    telefone: Optional[str] = None
    telefone_emergencia: Optional[str] = None
    email: Optional[EmailStr] = None
    
    # Dados Estrangeiro (se aplicável)
    estrangeiro: bool = False
    data_chegada_brasil: Optional[str] = None
    carteira_modelo_19: Optional[str] = None
    registro_geral_estrangeiro: Optional[str] = None
    naturalizado: Optional[bool] = None
    casado_brasileiro: Optional[bool] = None
    conjuge_nome: Optional[str] = None
    filhos_brasileiros: Optional[int] = None
    
    # PIS/PASEP
    pis_numero: Optional[str] = None
    pis_data_cadastro: Optional[str] = None
    pis_banco: Optional[str] = None
    pis_agencia: Optional[str] = None
    
    # Dados Bancários
    banco: Optional[str] = None
    banco_codigo: Optional[str] = None
    agencia: Optional[str] = None
    conta: Optional[str] = None
    tipo_conta: Optional[str] = None
    
    # FGTS
    fgts_optante: Optional[bool] = None
    fgts_data_opcao: Optional[str] = None
    fgts_banco: Optional[str] = None
    fgts_agencia: Optional[str] = None
    
    # Dados Contratuais
    cargo_id: Optional[str] = None
    cargo_nome: Optional[str] = None
    cbo: Optional[str] = None
    setor: Optional[str] = None
    data_admissao: str
    data_registro: Optional[str] = None
    data_demissao: Optional[str] = None
    tipo_contrato: Optional[str] = None
    salario_inicial: float = 0.0
    salario_atual: float = 0.0
    salario_hora: Optional[float] = None
    tipo_pagamento: Optional[str] = None
    tarefa: Optional[str] = None
    
    # Horário de Trabalho
    horario_entrada: Optional[str] = None
    horario_almoco_saida: Optional[str] = None
    horario_almoco_retorno: Optional[str] = None
    horario_saida: Optional[str] = None
    descanso_semanal: Optional[str] = None
    
    # Status
    situacao: str = "ativo"
    status: str = "ativo"
    
    # Relacionamentos
    dependentes: List[Dependente] = []
    alteracoes_salariais: List[AlteracaoSalarial] = []
    acidentes_trabalho: List[AcidenteTrabalho] = []
    contribuicoes_sindicais: List[ContribuicaoSindical] = []
    
    # Observações
    observacoes: Optional[str] = None
    documentos_urls: List[str] = []
    
    # Metadados
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
