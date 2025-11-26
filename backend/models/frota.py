"""
Modelos de gestão de frota
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, timezone
from enum import Enum
import uuid


class StatusVeiculo(str, Enum):
    disponivel = "disponivel"
    em_uso = "em_uso"
    manutencao = "manutencao"
    inativo = "inativo"
    reserva = "reserva"


class TipoVeiculo(str, Enum):
    carro = "carro"
    moto = "moto"
    caminhonete = "caminhonete"
    furgao = "furgao"
    van = "van"
    caminhao = "caminhao"


class CategoriaUsoVeiculo(str, Enum):
    equipes_tecnicas = "equipes_tecnicas"
    logistica = "logistica"
    administrativo = "administrativo"
    diretoria = "diretoria"


class TipoDespesaViagem(str, Enum):
    alimentacao = "alimentacao"
    hospedagem = "hospedagem"
    combustivel = "combustivel"
    pedagio = "pedagio"
    estacionamento = "estacionamento"
    outros = "outros"


class TipoCombustivel(str, Enum):
    gasolina = "gasolina"
    etanol = "etanol"
    diesel = "diesel"
    gnv = "gnv"


class FormaPagamentoDespesa(str, Enum):
    cartao_frota = "cartao_frota"
    dinheiro = "dinheiro"
    reembolso = "reembolso"
    credito_empresa = "credito_empresa"


class SituacaoMulta(str, Enum):
    pendente = "pendente"
    paga = "paga"
    recorrida = "recorrida"
    cancelada = "cancelada"


class TipoManutencao(str, Enum):
    preventiva = "preventiva"
    corretiva = "corretiva"
    pneus = "pneus"
    oleo = "oleo"
    revisao = "revisao"
    outro = "outro"


class StatusManutencao(str, Enum):
    agendada = "agendada"
    em_andamento = "em_andamento"
    concluida = "concluida"
    cancelada = "cancelada"


class DadosSeguroVeiculo(BaseModel):
    model_config = ConfigDict(extra="ignore")
    seguradora: str
    numero_apolice: str
    data_vencimento: str
    valor_apolice: Optional[float] = None
    cobertura: Optional[str] = None


class Veiculo(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    
    # Dados gerais
    codigo_interno: Optional[str] = None
    tipo: TipoVeiculo = TipoVeiculo.carro
    placa: str
    renavam: Optional[str] = None
    marca: str
    modelo: str
    ano_fabricacao: int
    ano_modelo: int
    cor: str
    chassi: Optional[str] = None
    categoria_uso: CategoriaUsoVeiculo = CategoriaUsoVeiculo.equipes_tecnicas
    
    # Documentação
    data_vencimento_ipva: Optional[str] = None
    ipva_pago: bool = False
    valor_ipva: Optional[float] = None
    data_vencimento_licenciamento: Optional[str] = None
    licenciamento_pago: bool = False
    comprovante_licenciamento_url: Optional[str] = None
    data_vencimento_seguro_obrigatorio: Optional[str] = None
    seguro_particular: Optional[DadosSeguroVeiculo] = None
    
    # Parâmetros de controle
    km_inicial: float
    km_atual: float = 0.0
    km_proxima_revisao: Optional[float] = None
    intervalo_revisao_km: float = 10000.0
    intervalo_revisao_meses: int = 6
    data_ultima_revisao: Optional[str] = None
    
    # Controle de óleo e manutenções
    km_troca_oleo: float = 10000.0
    km_ultima_troca_oleo: float = 0.0
    km_proxima_troca_oleo: float = 10000.0
    km_pneus_dianteiros: float = 0.0
    km_pneus_traseiros: float = 0.0
    
    # Vinculação
    equipe_id: Optional[str] = None
    equipe_nome: Optional[str] = None
    motorista_responsavel_id: Optional[str] = None
    motorista_responsavel_nome: Optional[str] = None
    motorista_atual_id: Optional[str] = None
    motorista_atual_nome: Optional[str] = None
    
    # Status e controle
    status: StatusVeiculo = StatusVeiculo.disponivel
    jornada_ativa_id: Optional[str] = None
    ativo: bool = True
    
    # Alertas
    tem_alerta: bool = False
    alerta_tipo: Optional[str] = None
    alerta_descricao: Optional[str] = None
    
    # Consumo médio
    consumo_medio_km_l: Optional[float] = None
    custo_medio_por_km: Optional[float] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ChecklistJornada(BaseModel):
    model_config = ConfigDict(extra="ignore")
    calibracao_pneus: bool
    nivel_agua_radiador: bool
    nivel_oleo: bool
    farois_lanternas: bool
    km_inicial: float
    observacoes: Optional[str] = None


class Jornada(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    motorista_id: str
    motorista_nome: str
    data_inicio: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data_fim: Optional[datetime] = None
    km_inicial: float
    km_final: Optional[float] = None
    km_rodados: Optional[float] = None
    checklist_inicio: ChecklistJornada
    ocorrencias: Optional[str] = None
    tem_ocorrencia_anormal: bool = False
    ativa: bool = True
    localizacoes: List[dict] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DespesaViagem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    jornada_id: str
    veiculo_id: str
    motorista_id: str
    motorista_nome: str
    tipo: TipoDespesaViagem
    valor: float
    descricao: str
    comprovante_url: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    local: Optional[str] = None
    data: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    alerta_extrapolacao: bool = False
    percentual_extrapolacao: Optional[float] = None
    # Campos específicos para combustível
    km_odometro: Optional[float] = None
    valor_por_litro: Optional[float] = None
    litros_abastecidos: Optional[float] = None
    tipo_combustivel: Optional[TipoCombustivel] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Multa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    numero_auto_infracao: str
    tipo_infracao: str
    valor: float
    pontos_cnh: Optional[int] = 0
    data_infracao: str
    local_infracao: str
    motorista_id: Optional[str] = None
    motorista_nome: Optional[str] = None
    situacao: SituacaoMulta = SituacaoMulta.pendente
    data_vencimento: Optional[str] = None
    data_pagamento: Optional[str] = None
    observacoes: Optional[str] = None
    comprovante_pagamento_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Oficina(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    cnpj: Optional[str] = None
    telefone: str
    email: Optional[str] = None
    endereco: str
    cidade: str
    estado: str
    cep: Optional[str] = None
    especialidades: List[str] = []
    observacoes: Optional[str] = None
    ativa: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ManutencaoVeiculo(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    tipo: TipoManutencao
    descricao: str
    km_veiculo: float
    data_agendamento: Optional[str] = None
    data_realizacao: Optional[str] = None
    oficina_id: Optional[str] = None
    oficina_nome: Optional[str] = None
    valor: Optional[float] = None
    status: StatusManutencao = StatusManutencao.agendada
    pecas_trocadas: Optional[str] = None
    observacoes: Optional[str] = None
    comprovante_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Abastecimento(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    motorista_id: str
    motorista_nome: str
    data: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    km_atual: float
    tipo_combustivel: TipoCombustivel
    litros: float
    valor_litro: float
    valor_total: float
    posto: Optional[str] = None
    cidade: Optional[str] = None
    forma_pagamento: FormaPagamentoDespesa = FormaPagamentoDespesa.cartao_frota
    comprovante_url: Optional[str] = None
    km_l: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Viagem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    motorista_id: str
    motorista_nome: str
    origem: str
    destino: str
    km_inicial: float
    km_final: Optional[float] = None
    km_rodados: Optional[float] = None
    data_saida: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data_chegada: Optional[datetime] = None
    finalizada: bool = False
    os_ids: List[str] = []
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
