from fastapi import FastAPI, APIRouter, HTTPException, Cookie, Response, Depends, Header, UploadFile, File, Form
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from passlib.context import CryptContext
import jwt
from enum import Enum
import base64


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_DAYS = 7

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ========== MODELS ==========

class UserRole(str, Enum):
    admin = "admin"
    supervisor = "supervisor"
    financeiro = "financeiro"
    rh = "rh"
    vendas = "vendas"
    tecnico = "tecnico"

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    picture: Optional[str] = None
    role: UserRole = UserRole.tecnico
    password_hash: Optional[str] = None  # For JWT auth
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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


class Tecnico(BaseModel):
    model_config = ConfigDict(extra="ignore")
    nome: str

class Equipe(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    senha_hash: str
    telefone: str
    placa_veiculo: Optional[str] = None
    tecnicos: List[Tecnico]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Cliente(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    numero_cliente: Optional[int] = None
    bic: Optional[str] = None
    nome: str
    nome_fantasia: Optional[str] = None
    cnpj_cpf: Optional[str] = None
    tipo: Optional[Literal["residencial", "comercial", "industrial"]] = None
    cep: Optional[str] = None
    logradouro: Optional[str] = None
    numero: Optional[str] = None
    bairro: Optional[str] = None
    cidade: Optional[str] = None
    email: Optional[str] = None
    telefone: str
    ponto_focal: Optional[str] = None
    endereco: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    os: Optional[str] = None
    valor_orcado: Optional[float] = None
    geolocalizacao: Optional[str] = None
    quantidade_cilindros: Optional[int] = None
    quantidade_tubulacao_estimada: Optional[float] = None
    consultor_comercial: Optional[str] = None
    data_prevista_inicio: Optional[str] = None
    prazo_final: Optional[str] = None
    equipe_id: Optional[str] = None
    equipe_nome: Optional[str] = None
    os_ativada: bool = False
    etapas: Optional[List[EtapaObra]] = None
    percentual_conclusao: float = 0.0
    notas_fiscais: Optional[List[dict]] = None
    notas: Optional[List[Nota]] = None
    # Dados de Faturamento
    nf_servicos_numero: Optional[str] = None
    nf_servicos_valor: Optional[float] = None
    nf_material_numero: Optional[str] = None
    nf_material_valor: Optional[float] = None
    data_faturamento: Optional[str] = None
    data_previsao_pagamento: Optional[str] = None
    data_pagamento_efetivo: Optional[str] = None
    receita_id: Optional[str] = None  # ID da receita criada automaticamente
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusOS(str, Enum):
    pendente = "pendente"
    em_deslocamento = "em_deslocamento"
    em_execucao = "em_execucao"
    pausada = "pausada"
    concluida = "concluida"
    faturada = "faturada"

class TipoServico(str, Enum):
    instalacao = "instalacao"
    manutencao = "manutencao"
    vistoria = "vistoria"
    emergencial = "emergencial"

class Prioridade(str, Enum):
    baixa = "baixa"
    media = "media"
    alta = "alta"
    critica = "critica"

class OrdemServico(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cliente_id: str
    cliente_nome: str  # Denormalized for display
    tipo_servico: TipoServico
    descricao: str
    endereco: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    prioridade: Prioridade = Prioridade.media
    tecnico_id: Optional[str] = None
    tecnico_nome: Optional[str] = None
    status: StatusOS = StatusOS.pendente
    data_agendamento: Optional[datetime] = None
    data_inicio: Optional[datetime] = None
    data_conclusao: Optional[datetime] = None
    materiais_previstos: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChecklistItem(BaseModel):
    item: str
    status: Literal["ok", "nao_ok", "na"]  # OK, Não OK, Não se aplica

class ChecklistPreenchido(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    os_id: str
    items: List[ChecklistItem]
    observacoes: Optional[str] = None
    fotos_urls: List[str] = []  # URLs das fotos
    assinatura_cliente: Optional[str] = None  # Base64 da assinatura
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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
    comprovante_url: Optional[str] = None  # URL da foto do comprovante
    comprovante_base64: Optional[str] = None  # Comprovante em base64
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    equipe_id: Optional[str] = None
    equipe_nome: Optional[str] = None
    quantidade_tecnicos: Optional[int] = 1
    usuario_id: Optional[str] = None
    usuario_nome: Optional[str] = None
    status: StatusDespesa = StatusDespesa.pendente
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
    status: Literal["enviado", "aprovado", "rejeitado"] = "enviado"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Lead(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    email: Optional[EmailStr] = None
    telefone: str
    etapa: Literal["prospeccao", "orcamento", "negociacao", "fechamento", "perdido"] = "prospeccao"
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ========== GESTÃO DE FROTA - MODELS ==========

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

class DadosSeguroVeiculo(BaseModel):
    """Dados do seguro particular do veículo"""
    model_config = ConfigDict(extra="ignore")
    seguradora: str
    numero_apolice: str
    data_vencimento: str
    valor_apolice: Optional[float] = None
    cobertura: Optional[str] = None  # Cobertura total, terceiros, etc

class Veiculo(BaseModel):
    """Modelo completo de veículo conforme requisitos de gestão de frota"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    
    # Dados gerais
    codigo_interno: Optional[str] = None  # Código interno da empresa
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
    data_vencimento_seguro_obrigatorio: Optional[str] = None  # DPVAT
    seguro_particular: Optional[DadosSeguroVeiculo] = None
    
    # Parâmetros de controle
    km_inicial: float
    km_atual: float = 0.0
    km_proxima_revisao: Optional[float] = None
    intervalo_revisao_km: float = 10000.0  # Padrão: a cada 10.000 km
    intervalo_revisao_meses: int = 6  # Padrão: a cada 6 meses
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
    motorista_responsavel_id: Optional[str] = None  # Técnico motorista fixo da equipe
    motorista_responsavel_nome: Optional[str] = None
    motorista_atual_id: Optional[str] = None  # Motorista em uso no momento
    motorista_atual_nome: Optional[str] = None
    
    # Status e controle
    status: StatusVeiculo = StatusVeiculo.disponivel
    jornada_ativa_id: Optional[str] = None
    ativo: bool = True
    
    # Alertas
    tem_alerta: bool = False
    alerta_tipo: Optional[str] = None
    alerta_descricao: Optional[str] = None
    
    # Consumo médio (calculado automaticamente)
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
    localizacoes: List[dict] = []  # [{lat, lng, timestamp}]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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
    debito_empresa = "debito_empresa"

class DespesaViagem(BaseModel):
    """Despesa de viagem expandida"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    jornada_id: Optional[str] = None
    viagem_id: Optional[str] = None  # Se vinculada a uma Viagem
    veiculo_id: str
    veiculo_placa: Optional[str] = None
    motorista_id: str
    motorista_nome: str
    tipo: TipoDespesaViagem
    valor: float
    data: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Campos específicos para combustível
    tipo_combustivel: Optional[TipoCombustivel] = None
    km_odometro: Optional[float] = None
    valor_por_litro: Optional[float] = None
    litros_abastecidos: Optional[float] = None
    km_desde_ultimo_abastecimento: Optional[float] = None
    consumo_calculado_km_l: Optional[float] = None  # Calculado automaticamente
    posto_nome: Optional[str] = None
    
    # Geolocalização
    cidade: Optional[str] = None
    uf: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    local: Optional[str] = None
    
    # Pagamento
    forma_pagamento: FormaPagamentoDespesa = FormaPagamentoDespesa.cartao_frota
    
    # Comprovante e observações
    comprovante_url: Optional[str] = None
    numero_nota_fiscal: Optional[str] = None
    descricao: Optional[str] = None
    
    # Alertas
    alerta_extrapolacao: bool = False
    percentual_extrapolacao: Optional[float] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SituacaoMulta(str, Enum):
    pendente = "pendente"
    paga = "paga"
    em_recurso = "em_recurso"
    cancelada = "cancelada"

class Multa(BaseModel):
    """Multa de trânsito expandida"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    motorista_id: str
    motorista_nome: str
    data_infracao: str
    hora_infracao: Optional[str] = None
    cidade: str
    uf: str
    local: str  # Endereço/rodovia
    tipo_infracao: Optional[str] = None  # Velocidade, estacionamento, etc
    descricao_infracao: str
    valor: float
    valor_com_desconto: Optional[float] = None
    pontos_cnh: Optional[int] = None
    data_vencimento_com_desconto: Optional[str] = None
    data_vencimento_final: Optional[str] = None
    situacao: SituacaoMulta = SituacaoMulta.pendente
    data_pagamento: Optional[str] = None
    valor_pago: Optional[float] = None
    comprovante_notificacao_url: Optional[str] = None
    comprovante_pagamento_url: Optional[str] = None
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TipoManutencao(str, Enum):
    revisao_periodica = "revisao_periodica"
    troca_oleo = "troca_oleo"
    troca_filtros = "troca_filtros"
    troca_pneus = "troca_pneus"
    freios = "freios"
    suspensao = "suspensao"
    eletrica = "eletrica"
    ar_condicionado = "ar_condicionado"
    alinhamento_balanceamento = "alinhamento_balanceamento"
    outros = "outros"

class Oficina(BaseModel):
    """Cadastro de oficinas"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    tipo: str  # "interna" ou "externa"
    cnpj: Optional[str] = None
    telefone: Optional[str] = None
    email: Optional[str] = None
    endereco: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    especialidades: List[str] = []  # Ex: ["mecanica", "eletrica", "funilaria"]
    ativa: bool = True
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ItemManutencao(BaseModel):
    """Item trocado/reparado em uma manutenção"""
    model_config = ConfigDict(extra="ignore")
    descricao: str
    quantidade: int = 1
    valor_unitario: Optional[float] = None
    valor_total: Optional[float] = None

class ManutencaoVeiculo(BaseModel):
    """Manutenção de veículo expandida"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    tipo: TipoManutencao
    descricao: str
    data_manutencao: str
    km_veiculo: float
    oficina_id: Optional[str] = None
    oficina_nome: Optional[str] = None
    valor_mao_obra: Optional[float] = None
    valor_pecas: Optional[float] = None
    valor_total: Optional[float] = None
    itens_trocados: List[ItemManutencao] = []
    proxima_manutencao_km: Optional[float] = None
    proxima_manutencao_data: Optional[str] = None
    garantia_meses: Optional[int] = None
    numero_nota_fiscal: Optional[str] = None
    anexo_nota_fiscal_url: Optional[str] = None
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Viagem(BaseModel):
    """Viagem detalhada entre cidades vinculada a OS"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    equipe_id: Optional[str] = None
    equipe_nome: Optional[str] = None
    motorista_id: str
    motorista_nome: str
    cidade_origem: str
    cidade_destino: str
    data_hora_saida: datetime
    data_hora_retorno: Optional[datetime] = None
    km_saida: float
    km_chegada: Optional[float] = None
    km_percorridos: Optional[float] = None
    # Vinculação com ordens de serviço
    ordens_servico_ids: List[str] = []
    # Custos da viagem
    valor_pedagios: Optional[float] = None
    valor_combustivel: Optional[float] = None
    valor_alimentacao: Optional[float] = None
    valor_hospedagem: Optional[float] = None
    valor_outros: Optional[float] = None
    valor_total: Optional[float] = None
    observacoes: Optional[str] = None
    finalizada: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Abastecimento(BaseModel):
    """Registro detalhado de abastecimento (histórico e cálculo de consumo)"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    veiculo_id: str
    veiculo_placa: str
    motorista_id: str
    motorista_nome: str
    data_hora: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Dados do abastecimento
    posto_nome: Optional[str] = None
    cidade: str
    uf: Optional[str] = None
    tipo_combustivel: TipoCombustivel
    km_odometro: float
    quantidade_litros: float
    valor_por_litro: float
    valor_total: float
    forma_pagamento: FormaPagamentoDespesa
    tanque_completo: bool = False  # Se encheu o tanque
    
    # Cálculos automáticos
    km_desde_ultimo: Optional[float] = None
    consumo_km_l: Optional[float] = None
    custo_por_km: Optional[float] = None
    
    # Localização
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    
    # Comprovante
    comprovante_url: Optional[str] = None
    numero_nota_fiscal: Optional[str] = None
    
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ConfiguracaoFrota(BaseModel):
    """Configurações expandidas do módulo de frota"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="config_frota")
    
    # Limites de despesas
    limite_alimentacao: float = 50.0
    limite_hospedagem: float = 200.0
    limite_pedagio_por_viagem: float = 500.0
    
    # Consumo esperado por tipo de veículo
    km_por_litro_carro: float = 10.0
    km_por_litro_moto: float = 25.0
    km_por_litro_caminhonete: float = 8.0
    km_por_litro_furgao: float = 7.0
    alerta_extrapolacao_percentual: float = 10.0
    
    # Manutenções
    km_troca_oleo: float = 10000.0
    km_alerta_troca_oleo: float = 1000.0
    intervalo_revisao_meses: int = 6
    km_troca_pneus: float = 50000.0
    km_alinhamento: float = 20000.0
    
    # Alertas de vencimentos
    dias_alerta_ipva: int = 30
    dias_alerta_licenciamento: int = 30
    dias_alerta_seguro: int = 30
    dias_alerta_multas: int = 15
    
    # Notificações
    enviar_email_alertas: bool = True
    email_gestor_frota: Optional[str] = None
    
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CNH(BaseModel):
    model_config = ConfigDict(extra="ignore")
    numero: str
    categoria: str  # "A", "B", "AB", "C", "D", "E", etc
    validade: str
    foto_url: Optional[str] = None

class Funcionario(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str  # Vincula ao usuário do sistema
    nome: str
    email: str
    funcao: str  # "Supervisor", "Gestor", "Tecnico Mecanico", "Auxiliar Mecanico"
    habilitado_motorista: bool = False
    cnh: Optional[CNH] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))



# ========== GESTÃO DE RH - MODELS ==========

# FO05 - Descrição de Cargo
class RequisitosBIP(BaseModel):
    """Requisitos específicos do Programa BIP (RE01 - Tabela E.1 e E.2)"""
    model_config = ConfigDict(extra="ignore")
    codigo: str  # Ex: "E.1.1", "E.2.3"
    descricao: str
    obrigatorio: bool = True

class CompetenciaCargo(BaseModel):
    """Competências técnicas ou comportamentais do cargo"""
    model_config = ConfigDict(extra="ignore")
    tipo: str  # "tecnica" ou "comportamental"
    descricao: str
    nivel_requerido: str  # "basico", "intermediario", "avancado"

class DescricaoCargo(BaseModel):
    """FO05 - Descrição de Cargo"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    codigo: str  # Ex: "DC-001"
    nome: str
    area_setor: str
    versao: str = "1.0"
    data_versao: str
    # Requisitos mínimos
    escolaridade_minima: str
    experiencia_minima: str  # Em anos ou descrição
    cursos_obrigatorios: List[str] = []
    # Competências
    competencias_tecnicas: List[CompetenciaCargo] = []
    competencias_comportamentais: List[CompetenciaCargo] = []
    # Requisitos BIP
    requisitos_bip: List[RequisitosBIP] = []
    # Descrição das atividades
    atribuicoes: str
    responsabilidades: str
    condicoes_trabalho: Optional[str] = None
    ativo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Documentos e Certificados
class DocumentoFuncionario(BaseModel):
    """Documentos comprobatórios do funcionário"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tipo: str  # "certificado", "historico", "experiencia", "cnh", "ctps", "rg", "cpf"
    descricao: str
    url_arquivo: str
    original_com_funcionario: bool = True
    copia_arquivada: bool = True
    data_emissao: Optional[str] = None
    data_validade: Optional[str] = None
    observacoes: Optional[str] = None
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# FO06 - Ficha Individual
class ResultadoEntrevista(BaseModel):
    """Resultado da entrevista de admissão"""
    model_config = ConfigDict(extra="ignore")
    data_entrevista: str
    entrevistador: str  # Nome do responsável
    resultado: str  # "apto", "inapto", "apto_com_capacitacao"
    resumo_entrevista: str
    competencias_avaliadas: List[dict] = []  # [{competencia, nivel_apresentado, atende}]
    lacunas_identificadas: List[str] = []  # Competências que precisam desenvolvimento
    parecer_diretoria: str
    aprovado_diretoria: bool = False
    data_aprovacao: Optional[str] = None

class ChecklistIntegracao(BaseModel):
    """Checklist de integração do novo funcionário"""
    model_config = ConfigDict(extra="ignore")
    data_integracao: str
    responsavel_integracao: str
    apresentacao_empresa: bool = False
    atribuicoes_operacionais: bool = False
    sistema_gestao_qualidade: bool = False
    politicas_internas: bool = False
    seguranca_trabalho: bool = False
    observacoes: Optional[str] = None

class RegistroHistorico(BaseModel):
    """Registro de eventos no histórico do funcionário"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    data: str
    tipo: str  # "promocao", "transferencia", "avaliacao", "advertencia", "elogio", "alteracao_salario"
    descricao: str
    responsavel: str
    observacoes: Optional[str] = None

class FichaIndividual(BaseModel):
    """FO06 - Ficha Individual do Funcionário"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    funcionario_id: str
    cargo_id: str
    cargo_nome: str
    cargo_versao: str
    # Resultado da seleção
    resultado_entrevista: ResultadoEntrevista
    # Integração
    checklist_integracao: ChecklistIntegracao
    # Documentos verificados
    documentos_verificados: List[DocumentoFuncionario] = []
    # Histórico
    historico_registros: List[RegistroHistorico] = []
    # Avaliações anuais
    ultima_avaliacao: Optional[str] = None
    proxima_avaliacao: Optional[str] = None
    # Controle IT02
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# FO08 - Programa de Capacitação
class ModuloTreinamento(BaseModel):
    """Módulo individual de treinamento"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    tipo: str  # "interno", "externo"
    carga_horaria: int  # Em horas
    instrutor: Optional[str] = None
    objetivo: str
    conteudo_programatico: str
    publico_alvo: str  # Cargos ou áreas
    periodicidade: Optional[str] = None  # "anual", "semestral", "unico"
    ativo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TreinamentoFuncionario(BaseModel):
    """Vínculo entre funcionário e treinamento"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    funcionario_id: str
    funcionario_nome: str
    modulo_treinamento_id: str
    modulo_treinamento_nome: str
    # Status e datas
    status: str  # "programado", "realizado", "reprogramado", "cancelado"
    data_programada: str
    data_realizada: Optional[str] = None
    data_reprogramada: Optional[str] = None
    motivo_reprogramacao: Optional[str] = None
    # Realização
    instrutor: Optional[str] = None
    carga_horaria_realizada: Optional[int] = None
    local: Optional[str] = None
    tipo_realizacao: Optional[str] = None  # "presencial", "online", "hibrido"
    # Certificado
    certificado_url: Optional[str] = None
    certificado_numero: Optional[str] = None
    # Controle IT02
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AvaliacaoEficaciaTreinamento(BaseModel):
    """Avaliação da eficácia do treinamento"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    treinamento_id: str
    funcionario_id: str
    avaliador: str
    data_avaliacao: str
    # Avaliação
    resultado: str  # "eficaz", "parcialmente_eficaz", "nao_eficaz"
    criterios_avaliacao: List[dict] = []  # [{criterio, nota, observacao}]
    pontos_fortes: Optional[str] = None
    pontos_melhoria: Optional[str] = None
    aplicacao_pratica: bool = False
    # Ações
    requer_novo_treinamento: bool = False
    treinamento_reprogramado_id: Optional[str] = None
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# FO07 - Cronograma Anual de Treinamento
class CronogramaAnualTreinamento(BaseModel):
    """Cronograma orientativo anual de treinamentos"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ano: int
    modulo_treinamento_id: str
    modulo_treinamento_nome: str
    # Planejamento
    mes_previsto: int  # 1 a 12
    semana_prevista: Optional[int] = None
    publico_alvo: str
    numero_vagas: Optional[int] = None
    # Status
    status: str  # "planejado", "confirmado", "realizado", "cancelado"
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# FO27 - Níveis de Qualificação
class NivelQualificacao(BaseModel):
    """FO27 - Níveis de qualificação por função/área técnica"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cargo_id: str
    cargo_nome: str
    area_tecnica: str
    # Níveis (exemplo: 1-Trainee, 2-Junior, 3-Pleno, 4-Senior, 5-Especialista)
    nivel: int
    nivel_nome: str
    descricao: str
    requisitos: List[str] = []
    competencias_requeridas: List[str] = []
    tempo_minimo_funcao: Optional[int] = None  # Em meses
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QualificacaoFuncionario(BaseModel):
    """Vínculo entre funcionário e nível de qualificação"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    funcionario_id: str
    nivel_qualificacao_id: str
    data_obtencao: str
    avaliador: str
    observacoes: Optional[str] = None
    ativo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Entidade Principal - Funcionário (expandida)
class DadosContratuais(BaseModel):
    """Dados contratuais do funcionário"""
    model_config = ConfigDict(extra="ignore")
    data_admissao: str
    tipo_contrato: str  # "CLT", "PJ", "Temporario", "Estagio"
    jornada_trabalho: str  # Ex: "44h semanais"
    turno: str  # "manha", "tarde", "noite", "integral"
    salario: float
    cargo_id: str
    cargo_nome: str
    area_setor: str
    data_termino_experiencia: Optional[str] = None
    data_efetivacao: Optional[str] = None

class FuncionarioRH(BaseModel):
    """Funcionário - Entidade principal do RH"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    # Dados pessoais
    nome_completo: str
    cpf: str
    rg: str
    data_nascimento: str
    estado_civil: str
    genero: Optional[str] = None
    # Contatos
    telefone: str
    email: str
    endereco_completo: str
    cidade: str
    estado: str
    cep: str
    # Dados contratuais
    dados_contratuais: DadosContratuais
    # Situação
    situacao: str  # "ativo", "desligado", "ferias", "afastado", "experiencia"
    data_desligamento: Optional[str] = None
    motivo_desligamento: Optional[str] = None
    # Relacionamentos
    ficha_individual_id: Optional[str] = None
    user_id: Optional[str] = None  # Vincula com usuário do sistema se aplicável
    # CNH (para motoristas)
    habilitado_motorista: bool = False
    cnh_numero: Optional[str] = None
    cnh_categoria: Optional[str] = None
    cnh_validade: Optional[str] = None
    cnh_foto_url: Optional[str] = None
    # Controle IT02
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Avaliação Anual
class AvaliacaoAnual(BaseModel):
    """Avaliação anual do funcionário"""
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    funcionario_id: str
    ano: int
    data_avaliacao: str
    avaliador: str
    # Critérios de avaliação
    criterios: List[dict] = []  # [{criterio, nota, peso, observacao}]
    nota_final: float
    # Feedback
    pontos_fortes: str
    pontos_desenvolvimento: str
    metas_proxima_avaliacao: List[str] = []
    # Plano de desenvolvimento
    treinamentos_recomendados: List[str] = []
    # Decisões
    aprovado_promocao: bool = False
    reajuste_salarial: bool = False
    percentual_reajuste: Optional[float] = None
    observacoes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ========== AUTH HELPERS ==========

async def get_current_user(session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)) -> Optional[User]:
    """Get current user from session token (cookie or header)"""
    try:
        token = session_token
        
        # Fallback to Authorization header
        if not token and authorization:
            if authorization.startswith('Bearer '):
                token = authorization[7:]
        
        if not token:
            return None
        
        # Check session in database
        session = await db.user_sessions.find_one({"session_token": token})
        if not session:
            return None
        
        # Check if expired
        expires_at = session["expires_at"]
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        
        if expires_at < datetime.now(timezone.utc):
            return None
        
        # Get user
        user_doc = await db.users.find_one({"id": session["user_id"]}, {"_id": 0})
        if not user_doc:
            return None
        
        # Convert datetime strings to datetime objects
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
    except Exception as e:
        logger.error(f"Error in get_current_user: {str(e)}")
        return None

def require_auth(user: Optional[User] = Depends(get_current_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

def require_role(allowed_roles: List[UserRole]):
    def role_checker(user: User = Depends(require_auth)):
        if user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker


# ========== AUTH ROUTES ==========

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: UserRole = UserRole.tecnico

class UserLogin(BaseModel):
    email: EmailStr
    password: str

@api_router.post("/auth/register")
async def register(data: UserRegister):
    """Register new user (JWT)"""
    # Check if user exists
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=data.email,
        name=data.name,
        role=data.role,
        password_hash=pwd_context.hash(data.password)
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create session
    session_token = str(uuid.uuid4())
    session = UserSession(
        user_id=user.id,
        session_token=session_token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    )
    
    session_dict = session.model_dump()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    
    await db.user_sessions.insert_one(session_dict)
    
    # Set cookie
    response = JSONResponse(content={"user": {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "picture": user.picture
    }})
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=JWT_EXPIRATION_DAYS * 24 * 60 * 60
    )
    
    return response

@api_router.post("/auth/login")
async def login(data: UserLogin):
    """Login user (JWT)"""
    # Find user
    user_doc = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**user_doc)
    
    # Verify password
    if not user.password_hash or not pwd_context.verify(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create session
    session_token = str(uuid.uuid4())
    session = UserSession(
        user_id=user.id,
        session_token=session_token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    )
    
    session_dict = session.model_dump()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    
    await db.user_sessions.insert_one(session_dict)
    
    # Set cookie
    response = JSONResponse(content={"user": {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "picture": user.picture
    }})
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=JWT_EXPIRATION_DAYS * 24 * 60 * 60
    )
    
    return response

@api_router.get("/auth/me")
async def get_me(user: User = Depends(require_auth)):
    """Get current user"""
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "picture": user.picture
    }

@api_router.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    """Logout user"""
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", samesite="none", secure=True)
    return {"message": "Logged out"}

@api_router.post("/auth/emergent/session")
async def emergent_session(session_id: str = Header(None, alias="X-Session-ID")):
    """Exchange Emergent session_id for user data"""
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    # Call Emergent API
    async with httpx.AsyncClient() as client:
        response = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        data = response.json()
    
    # Check if user exists
    user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    
    if not user_doc:
        # Create new user
        user = User(
            email=data["email"],
            name=data["name"],
            picture=data.get("picture"),
            role=UserRole.tecnico  # Default role
        )
        
        user_dict = user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        
        await db.users.insert_one(user_dict)
    else:
        user = User(**user_doc)
    
    # Create our session
    our_session_token = str(uuid.uuid4())
    session = UserSession(
        user_id=user.id,
        session_token=our_session_token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    )
    
    session_dict = session.model_dump()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    
    await db.user_sessions.insert_one(session_dict)
    
    return {
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "picture": user.picture
        },
        "session_token": our_session_token
    }


# ========== CRM ROUTES ==========

@api_router.get("/clientes", response_model=List[Cliente])
async def get_clientes(user: User = Depends(require_auth)):
    # Ordenar por created_at decrescente (mais recentes primeiro)
    clientes = await db.clientes.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Limpar campos numéricos que podem estar como strings vazias
    for cliente in clientes:
        if cliente.get('valor_orcado') == '':
            cliente['valor_orcado'] = None
        if cliente.get('quantidade_cilindros') == '':
            cliente['quantidade_cilindros'] = None
        if cliente.get('quantidade_tubulacao_estimada') == '':
            cliente['quantidade_tubulacao_estimada'] = None
        
        # Serializar notas corretamente
        if cliente.get('notas'):
            for nota in cliente['notas']:
                if isinstance(nota.get('data_hora'), datetime):
                    nota['data_hora'] = nota['data_hora'].isoformat()
    
    return clientes

@api_router.post("/clientes", response_model=Cliente)
async def create_cliente(cliente: Cliente, user: User = Depends(require_auth)):
    # Gerar número sequencial do cliente (inicia em 1500)
    ultimo_cliente = await db.clientes.find_one({}, {"_id": 0, "numero_cliente": 1}, sort=[("numero_cliente", -1)])
    if ultimo_cliente and "numero_cliente" in ultimo_cliente:
        cliente.numero_cliente = ultimo_cliente["numero_cliente"] + 1
    else:
        cliente.numero_cliente = 1500
    
    # Inicializar etapas padrão
    if not cliente.etapas:
        etapas_padrao = [
            {"nome": "OS RECEBIDA", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "PRIMEIRO CONTATO", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "VISITA", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENVIO DADOS ULTRAGAZ", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENVIO PROJETO CLIENTE", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "CONSTRUIR ABRIGO", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "LIBERAR B190", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENTREGUE B190", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "AGENDAR MONTAGEM", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "EXECUÇÃO", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENVIAR PASTA", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "FATURAMENTO", "data_conclusao": None, "concluida": False, "observacoes": None}
        ]
        cliente.etapas = [EtapaObra(**etapa) for etapa in etapas_padrao]
    
    doc = cliente.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    if doc.get('etapas'):
        doc['etapas'] = [etapa if isinstance(etapa, dict) else etapa for etapa in doc['etapas']]
    await db.clientes.insert_one(doc)
    return cliente

@api_router.put("/clientes/{cliente_id}", response_model=Cliente)
async def update_cliente(cliente_id: str, cliente_update: dict, user: User = Depends(require_auth)):
    """Atualizar dados de um cliente"""
    # Não permitir alteração de alguns campos críticos
    campos_proibidos = ["id", "numero_cliente", "created_at"]
    for campo in campos_proibidos:
        if campo in cliente_update:
            del cliente_update[campo]
    
    # Atualizar cliente
    result = await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": cliente_update}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Buscar e retornar cliente atualizado
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    return cliente


@api_router.delete("/clientes/{cliente_id}")
async def delete_cliente(cliente_id: str, user: User = Depends(require_auth)):
    """Deletar um cliente e todas suas informações associadas"""
    # Buscar cliente antes de deletar
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Deletar receita associada se existir
    if cliente.get("receita_id"):
        await db.receitas.delete_one({"id": cliente.get("receita_id")})
    
    # Deletar cliente
    result = await db.clientes.delete_one({"id": cliente_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    return {"success": True, "message": "Cliente excluído com sucesso"}

@api_router.post("/clientes/excluir-multiplos")
async def delete_clientes_multiplos(cliente_ids: list[str], user: User = Depends(require_auth)):
    """Deletar múltiplos clientes de uma vez"""
    if not cliente_ids or len(cliente_ids) == 0:
        raise HTTPException(status_code=400, detail="Lista de IDs vazia")
    
    # Buscar clientes para deletar receitas associadas
    clientes = await db.clientes.find({"id": {"$in": cliente_ids}}, {"_id": 0}).to_list(1000)
    
    # Deletar receitas associadas
    receita_ids = [c.get("receita_id") for c in clientes if c.get("receita_id")]
    if receita_ids:
        await db.receitas.delete_many({"id": {"$in": receita_ids}})
    
    # Deletar clientes
    result = await db.clientes.delete_many({"id": {"$in": cliente_ids}})
    
    return {
        "success": True, 
        "message": f"{result.deleted_count} cliente(s) excluído(s) com sucesso",
        "deleted_count": result.deleted_count
    }


@api_router.post("/clientes/{cliente_id}/ativar-os")
async def ativar_os(cliente_id: str, user: User = Depends(require_auth)):
    """Ativar Ordem de Serviço de um cliente"""
    # Verificar se cliente existe
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Verificar se OS já está ativada
    if cliente.get("os_ativada"):
        raise HTTPException(status_code=400, detail="OS já está ativada")
    
    # Verificar se campos obrigatórios estão preenchidos
    if not cliente.get("os"):
        raise HTTPException(status_code=400, detail="Número da OS é obrigatório")
    
    # Ativar OS e marcar primeira etapa (OS RECEBIDA) com data atual
    data_atual = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    update_data = {
        "os_ativada": True
    }
    
    # Buscar nome da equipe se tiver equipe_id
    if cliente.get("equipe_id"):
        equipe = await db.equipes.find_one({"id": cliente["equipe_id"]}, {"_id": 0})
        if equipe:
            tecnicos_nomes = [t.get('nome', '') for t in equipe.get('tecnicos', [])]
            update_data["equipe_nome"] = " + ".join(tecnicos_nomes) if tecnicos_nomes else "Equipe"
    
    # Se não tem etapas, criar etapas padrão
    if not cliente.get("etapas"):
        etapas_padrao = [
            {"nome": "OS RECEBIDA", "data_conclusao": data_atual, "concluida": True, "observacoes": None, "atualizado_por": user.name, "atualizado_em": datetime.now(timezone.utc).isoformat()},
            {"nome": "PRIMEIRO CONTATO", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "VISITA", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENVIO DADOS ULTRAGAZ", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENVIO PROJETO CLIENTE", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "CONSTRUIR ABRIGO", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "LIBERAR B190", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENTREGUE B190", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "AGENDAR MONTAGEM", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "EXECUÇÃO", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "ENVIAR PASTA", "data_conclusao": None, "concluida": False, "observacoes": None},
            {"nome": "FATURAMENTO", "data_conclusao": None, "concluida": False, "observacoes": None}
        ]
        update_data["etapas"] = etapas_padrao
        update_data["percentual_conclusao"] = 8.33  # 1 de 12 etapas (OS RECEBIDA)
        
        # Adicionar prazo final se tiver data prevista
        if cliente.get("data_prevista_inicio"):
            update_data["prazo_final"] = cliente["data_prevista_inicio"]
    else:
        # Se já tem etapas, apenas marcar primeira como concluída
        cliente["etapas"][0]["data_conclusao"] = data_atual
        cliente["etapas"][0]["concluida"] = True
        cliente["etapas"][0]["atualizado_por"] = user.name
        cliente["etapas"][0]["atualizado_em"] = datetime.now(timezone.utc).isoformat()
        update_data["etapas"] = cliente["etapas"]
        update_data["percentual_conclusao"] = 8.33  # 1 de 12 etapas
        
        # Adicionar prazo final se tiver data prevista
        if cliente.get("data_prevista_inicio"):
            update_data["prazo_final"] = cliente["data_prevista_inicio"]
    
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "OS ativada com sucesso"}

@api_router.put("/clientes/{cliente_id}/etapas/{etapa_index}")
async def atualizar_etapa(
    cliente_id: str, 
    etapa_index: int, 
    etapa_data: dict,
    user: User = Depends(require_auth)
):
    """Atualizar uma etapa específica da obra"""
    # Buscar cliente
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    if not cliente.get("etapas") or etapa_index >= len(cliente["etapas"]):
        raise HTTPException(status_code=404, detail="Etapa não encontrada")
    
    # Atualizar etapa
    cliente["etapas"][etapa_index].update(etapa_data)
    
    # Adicionar informações de quem atualizou
    cliente["etapas"][etapa_index]["atualizado_por"] = user.name
    cliente["etapas"][etapa_index]["atualizado_por_id"] = user.id
    cliente["etapas"][etapa_index]["atualizado_em"] = datetime.now(timezone.utc).isoformat()
    
    # Se marcou como concluída, garantir que tem data
    if etapa_data.get("concluida") and not cliente["etapas"][etapa_index].get("data_conclusao"):
        cliente["etapas"][etapa_index]["data_conclusao"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Calcular percentual de conclusão (12 etapas, cada uma vale 8.33%)
    etapas_concluidas = sum(1 for etapa in cliente["etapas"] if etapa.get("concluida"))
    percentual = round(etapas_concluidas * 8.33, 2)
    
    # Atualizar no banco de dados
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": {
            "etapas": cliente["etapas"],
            "percentual_conclusao": percentual
        }}
    )
    
    return {"success": True, "message": "Etapa atualizada com sucesso", "percentual_conclusao": percentual}
@api_router.post("/clientes/{cliente_id}/faturamento")
async def registrar_faturamento(
    cliente_id: str,
    faturamento_data: dict,
    user: User = Depends(require_auth)
):
    """Registrar dados de faturamento e criar receita automaticamente"""
    from datetime import datetime, timedelta
    
    # Buscar cliente
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Calcular previsão de pagamento automaticamente
    data_faturamento_str = faturamento_data.get("data_faturamento")
    if data_faturamento_str:
        data_faturamento = datetime.strptime(data_faturamento_str, "%Y-%m-%d")
        dia = data_faturamento.day
        
        # Lógica: 1-15 → paga dia 15 do mês seguinte, 16-25 → paga dia 25 do mês seguinte
        if dia <= 15:
            # Próximo mês, dia 15
            if data_faturamento.month == 12:
                data_previsao = datetime(data_faturamento.year + 1, 1, 15)
            else:
                data_previsao = datetime(data_faturamento.year, data_faturamento.month + 1, 15)
        else:
            # Próximo mês, dia 25
            if data_faturamento.month == 12:
                data_previsao = datetime(data_faturamento.year + 1, 1, 25)
            else:
                data_previsao = datetime(data_faturamento.year, data_faturamento.month + 1, 25)
        
        data_previsao_pagamento = data_previsao.strftime("%Y-%m-%d")
    else:
        data_previsao_pagamento = faturamento_data.get("data_previsao_pagamento")
    
    # Atualizar dados de faturamento no cliente
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": {
            "nf_servicos_numero": faturamento_data.get("nf_servicos_numero"),
            "nf_servicos_valor": faturamento_data.get("nf_servicos_valor"),
            "nf_material_numero": faturamento_data.get("nf_material_numero"),
            "nf_material_valor": faturamento_data.get("nf_material_valor"),
            "data_faturamento": data_faturamento_str,
            "data_previsao_pagamento": data_previsao_pagamento
        }}
    )
    
    # Criar receita automaticamente
    valor_total = (faturamento_data.get("nf_servicos_valor", 0) or 0) + (faturamento_data.get("nf_material_valor", 0) or 0)
    mes_faturamento = data_faturamento_str[:7] if data_faturamento_str else datetime.now().strftime("%Y-%m")
    
    receita = {
        "id": str(uuid.uuid4()),
        "mes": mes_faturamento,
        "tipo": "faturada_nao_recebida",
        "descricao": f"Faturamento OS {cliente.get('os')} - {cliente.get('nome')}",
        "valor": valor_total,
        "cliente_id": cliente_id,
        "cliente_nome": cliente.get("nome"),
        "data_faturamento": data_faturamento_str,
        "data_prevista": data_previsao_pagamento,
        "observacoes": f"NF Serv: {faturamento_data.get('nf_servicos_numero')} | NF Mat: {faturamento_data.get('nf_material_numero')}",
        "criado_por": user.name,
        "criado_por_id": user.id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.receitas.insert_one(receita)
    
    # Salvar ID da receita no cliente
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": {"receita_id": receita["id"]}}
    )
    
    return {
        "success": True,
        "message": "Faturamento registrado com sucesso",
        "data_previsao_pagamento": data_previsao_pagamento,
        "receita_id": receita["id"]
    }


# Endpoints de Equipes
@api_router.get("/equipes", response_model=List[Equipe])
async def get_equipes(user: User = Depends(require_auth)):
    equipes = await db.equipes.find({}, {"_id": 0}).to_list(1000)
    return equipes

@api_router.post("/equipes", response_model=Equipe)
async def create_equipe(equipe: Equipe, user: User = Depends(require_auth)):
    # Hash da senha
    equipe.senha_hash = pwd_context.hash(equipe.senha_hash)
    
    doc = equipe.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()


@api_router.post("/clientes/{cliente_id}/notas")
async def adicionar_nota(
    cliente_id: str,
    nota_data: dict,
    user: User = Depends(require_auth)
):
    """Adicionar uma nota ao cliente/obra"""
    # Buscar cliente
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Criar nota
    nova_nota = {
        "id": str(uuid.uuid4()),
        "texto": nota_data.get("texto", ""),
        "usuario_nome": user.name,
        "usuario_id": user.id,
        "data_hora": datetime.now(timezone.utc).isoformat()
    }
    
    # Adicionar nota ao array
    notas = cliente.get("notas", [])
    notas.append(nova_nota)
    
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": {"notas": notas}}
    )
    
    return {"success": True, "message": "Nota adicionada com sucesso", "nota": nova_nota}

    if doc.get('tecnicos'):
        doc['tecnicos'] = [tecnico if isinstance(tecnico, dict) else tecnico.model_dump() for tecnico in doc['tecnicos']]
    
    await db.equipes.insert_one(doc)
    return equipe

@api_router.put("/equipes/{equipe_id}", response_model=Equipe)
async def update_equipe(equipe_id: str, equipe_update: dict, user: User = Depends(require_auth)):
    # Se houver senha nova, fazer hash
    if 'senha_hash' in equipe_update and equipe_update['senha_hash']:
        equipe_update['senha_hash'] = pwd_context.hash(equipe_update['senha_hash'])
    
    result = await db.equipes.update_one(
        {"id": equipe_id},
        {"$set": equipe_update}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Equipe não encontrada")
    
    equipe = await db.equipes.find_one({"id": equipe_id}, {"_id": 0})
    return equipe

@api_router.delete("/equipes/{equipe_id}")
async def delete_equipe(equipe_id: str, user: User = Depends(require_auth)):
    result = await db.equipes.delete_one({"id": equipe_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Equipe não encontrada")
    return {"success": True, "message": "Equipe deletada"}

    # Atualizar no banco
    await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": {
            "etapas": cliente["etapas"],
            "percentual_conclusao": percentual
        }}
    )
    
    return {
        "success": True, 
        "message": "Etapa atualizada com sucesso",
        "percentual_conclusao": percentual
    }

@api_router.get("/clientes/{cliente_id}/gerar-formularios")
async def gerar_formularios(cliente_id: str, user: User = Depends(require_auth)):
    """Gerar formulários preenchidos com dados do cliente"""
    from pypdf import PdfReader, PdfWriter
    from reportlab.pdfgen import canvas
    from reportlab.lib.pagesizes import letter
    from io import BytesIO
    from fastapi.responses import StreamingResponse
    
    # Buscar cliente
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    # Ler o PDF template
    template_path = "/app/backend/formularios_template.pdf"
    reader = PdfReader(template_path)
    writer = PdfWriter()
    
    # Preparar dados do cliente
    numero_projeto = cliente.get('numero_cliente', '')
    bic = cliente.get('bic', '')
    razao_social = cliente.get('nome', '')
    cnpj = cliente.get('cnpj_cpf', '')
    os = cliente.get('os', '')
    
    endereco_completo = ""
    if cliente.get('logradouro'):
        endereco_completo = f"{cliente.get('logradouro', '')}, {cliente.get('numero', '')}"
        if cliente.get('bairro'):
            endereco_completo += f" - {cliente.get('bairro', '')}"
        if cliente.get('cidade'):
            endereco_completo += f", {cliente.get('cidade', '')}"
    elif cliente.get('endereco'):
        endereco_completo = cliente.get('endereco', '')
    
    cep = cliente.get('cep', '')
    telefone = cliente.get('telefone', '')
    
    # Para cada página do PDF
    for page_num in range(len(reader.pages)):
        page = reader.pages[page_num]
        
        # Flag para saber se deve aplicar overlay
        should_overlay = False
        
        # Criar overlay com dados do cliente
        packet = BytesIO()
        can = canvas.Canvas(packet, pagesize=letter)
        can.setFont("Helvetica", 9)
        
        # Coordenadas aproximadas para os campos dos formulários
        # Página 3 (índice 2) - Registro de Inspeção do Teste de Estanqueidade
        if page_num == 2:
            should_overlay = True
            # Dados principais no topo
            can.drawString(80, 735, f"BIC: {bic}")
            can.drawString(250, 735, f"Projeto: {numero_projeto}")
            can.drawString(400, 735, f"OS: {os}")
            # Dados do cliente
            can.drawString(100, 715, razao_social)  # CLIENTE
            can.drawString(100, 695, endereco_completo)  # ENDEREÇO
            can.drawString(350, 695, cep)  # CEP
            can.drawString(100, 675, telefone)  # FONE
        
        # Página 4 (índice 3) - Registro de Inspeção Final de Instalação (página 1/2)
        elif page_num == 3:
            should_overlay = True
            # Dados principais no topo
            can.drawString(80, 730, f"BIC: {bic}")
            can.drawString(250, 730, f"Projeto: {numero_projeto}")
            can.drawString(400, 730, f"OS: {os}")
            # Dados do cliente
            can.drawString(100, 710, razao_social)  # CLIENTE
            can.drawString(100, 690, endereco_completo)  # ENDEREÇO
            can.drawString(350, 690, cep)  # CEP
        
        # Página 6 (índice 5) - Registro de Validação de Projeto e Treinamento
        elif page_num == 5:
            should_overlay = True
            # Dados principais no topo
            can.drawString(80, 745, f"BIC: {bic}")
            can.drawString(250, 745, f"Projeto: {numero_projeto}")
            can.drawString(400, 745, f"OS: {os}")
            # Dados do cliente
            can.drawString(100, 725, razao_social)  # Cliente
            can.drawString(100, 710, endereco_completo)  # Endereço
        
        can.save()
        
        # Aplicar overlay apenas se houver dados
        if should_overlay:
            packet.seek(0)
            overlay_pdf = PdfReader(packet)
            if len(overlay_pdf.pages) > 0:
                page.merge_page(overlay_pdf.pages[0])
        
        writer.add_page(page)
    
    # Salvar PDF modificado em memória
    output = BytesIO()
    writer.write(output)
    output.seek(0)
    
    # Retornar PDF como stream
    filename = f"formularios_{razao_social.replace(' ', '_')}.pdf"
    return StreamingResponse(
        output,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@api_router.get("/leads", response_model=List[Lead])
async def get_leads(user: User = Depends(require_auth)):
    leads = await db.leads.find({}, {"_id": 0}).to_list(1000)
    return leads

@api_router.post("/leads", response_model=Lead)
async def create_lead(lead: Lead, user: User = Depends(require_auth)):
    doc = lead.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.leads.insert_one(doc)
    return lead

@api_router.get("/orcamentos", response_model=List[Orcamento])
async def get_orcamentos(user: User = Depends(require_auth)):
    orcamentos = await db.orcamentos.find({}, {"_id": 0}).to_list(1000)
    return orcamentos

@api_router.post("/orcamentos", response_model=Orcamento)
async def create_orcamento(orcamento: Orcamento, user: User = Depends(require_auth)):
    doc = orcamento.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.orcamentos.insert_one(doc)
    return orcamento


# ========== OS ROUTES ==========

@api_router.get("/os", response_model=List[OrdemServico])
async def get_ordens_servico(user: User = Depends(require_auth)):
    # Técnicos só veem suas próprias OS
    query = {}
    if user.role == UserRole.tecnico:
        query = {"tecnico_id": user.id}
    
    os_list = await db.ordens_servico.find(query, {"_id": 0}).to_list(1000)
    
    # Convert datetime strings back to datetime
    for os in os_list:
        for field in ['created_at', 'updated_at', 'data_agendamento', 'data_inicio', 'data_conclusao']:
            if os.get(field) and isinstance(os[field], str):
                os[field] = datetime.fromisoformat(os[field])
    
    return os_list

@api_router.get("/os/{os_id}", response_model=OrdemServico)
async def get_os(os_id: str, user: User = Depends(require_auth)):
    os_doc = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    if not os_doc:
        raise HTTPException(status_code=404, detail="OS not found")
    
    # Convert datetime strings
    for field in ['created_at', 'updated_at', 'data_agendamento', 'data_inicio', 'data_conclusao']:
        if os_doc.get(field) and isinstance(os_doc[field], str):
            os_doc[field] = datetime.fromisoformat(os_doc[field])
    
    return OrdemServico(**os_doc)

@api_router.post("/os", response_model=OrdemServico)
async def create_os(os: OrdemServico, user: User = Depends(require_auth)):
    doc = os.model_dump()
    # Convert datetimes to ISO strings
    for field in ['created_at', 'updated_at', 'data_agendamento', 'data_inicio', 'data_conclusao']:
        if doc.get(field) and isinstance(doc[field], datetime):
            doc[field] = doc[field].isoformat()
    
    await db.ordens_servico.insert_one(doc)
    return os

class UpdateOSStatus(BaseModel):
    status: StatusOS

@api_router.patch("/os/{os_id}/status")
async def update_os_status(os_id: str, data: UpdateOSStatus, user: User = Depends(require_auth)):
    """Update OS status (used by technician app)"""
    now = datetime.now(timezone.utc).isoformat()
    update_fields = {"status": data.status, "updated_at": now}
    
    # Set timestamps based on status
    if data.status == StatusOS.em_execucao:
        update_fields["data_inicio"] = now
    elif data.status == StatusOS.concluida:
        update_fields["data_conclusao"] = now
    
    result = await db.ordens_servico.update_one(
        {"id": os_id},
        {"$set": update_fields}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="OS not found")
    
    return {"message": "Status updated"}


# ========== CHECKLIST ROUTES ==========

@api_router.get("/os/{os_id}/checklist")
async def get_checklist(os_id: str, user: User = Depends(require_auth)):
    checklist = await db.checklists.find_one({"os_id": os_id}, {"_id": 0})
    return checklist

@api_router.post("/os/{os_id}/checklist")
async def save_checklist(os_id: str, checklist: ChecklistPreenchido, user: User = Depends(require_auth)):
    checklist.os_id = os_id
    doc = checklist.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    # Upsert
    await db.checklists.update_one(
        {"os_id": os_id},
        {"$set": doc},
        upsert=True
    )
    
    return {"message": "Checklist saved"}


# ========== DESPESAS CAMPO ROUTES ==========

@api_router.get("/despesas-campo")
async def get_despesas(
    user: User = Depends(require_auth),
    status: Optional[str] = None,
    tipo: Optional[str] = None,
    limit: int = 100,
    skip: int = 0
):
    query = {}
    
    # Técnicos e usuários normais só veem suas próprias despesas
    if user.role not in [UserRole.admin, UserRole.financeiro]:
        query["usuario_id"] = user.id
    
    # Filtros
    if status:
        query["status"] = status
    
    if tipo:
        query["tipo"] = tipo
    
    # Buscar com paginação e ordenação (mais recentes primeiro)
    despesas = await db.despesas_campo.find(
        query, 
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Contar total
    total = await db.despesas_campo.count_documents(query)
    
    return JSONResponse({
        "despesas": despesas,
        "total": total,
        "skip": skip,
        "limit": limit
    })

@api_router.post("/despesas-campo")
async def create_despesa(
    tipo: str = Form(...),
    valor: float = Form(...),
    data: str = Form(...),
    quantidade_tecnicos: int = Form(1),
    descricao: Optional[str] = Form(None),
    equipe_id: Optional[str] = Form(None),
    equipe_nome: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    comprovante: UploadFile = File(None),
    user: User = Depends(require_auth)
):
    # Processar comprovante se enviado
    comprovante_base64 = None
    if comprovante:
        contents = await comprovante.read()
        comprovante_base64 = base64.b64encode(contents).decode('utf-8')
    
    # Criar despesa
    despesa_data = {
        "id": str(uuid.uuid4()),
        "tecnico_id": user.id,
        "tecnico_nome": user.name,
        "usuario_id": user.id,
        "usuario_nome": user.name,
        "tipo": tipo,
        "valor": valor,
        "descricao": descricao or f"Despesa de {tipo}",
        "data": datetime.fromisoformat(data).isoformat(),
        "quantidade_tecnicos": quantidade_tecnicos,
        "equipe_id": equipe_id,
        "equipe_nome": equipe_nome,
        "latitude": latitude,
        "longitude": longitude,
        "comprovante_base64": comprovante_base64,
        "forma_pagamento": "Dinheiro",
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.despesas_campo.insert_one(despesa_data)
    
    return JSONResponse({
        "message": "Despesa criada com sucesso",
        "id": despesa_data["id"]
    })

class AprovacaoDespesa(BaseModel):
    status: Literal["aprovada", "rejeitada"]

# ========== MODELOS FINANCEIROS ADM ==========

class DespesaAdministrativa(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    mes: str  # Formato: YYYY-MM
    categoria: Literal[
        "folha_impostos",  # INSS e FGTS
        "custeio_viagens",  # Alimentação, hospedagem, combustível
        "impostos",  # ISS e Simples
        "despesas_adm",  # Contador, internet, energia, custeio, água
        "veiculos"  # Manutenção corretiva, preventiva, seguro, emplacamento, pneus, extras
    ]
    subcategoria: Optional[str] = None  # Ex: "INSS", "FGTS", "Alimentação", etc
    descricao: str
    valor: float
    data_vencimento: Optional[str] = None
    data_pagamento: Optional[str] = None
    status: Literal["pendente", "pago"] = "pendente"
    observacoes: Optional[str] = None
    criado_por: Optional[str] = None
    criado_por_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Receita(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    mes: str  # Formato: YYYY-MM
    tipo: Literal["recebida", "faturada_nao_recebida", "concluida_nao_faturada", "futura"]
    descricao: str
    valor: float
    cliente_id: Optional[str] = None
    cliente_nome: Optional[str] = None
    data_recebimento: Optional[str] = None  # Para tipo "recebida"
    data_faturamento: Optional[str] = None  # Para tipo "faturada_nao_recebida"
    data_conclusao: Optional[str] = None  # Para tipo "concluida_nao_faturada"
    data_prevista: Optional[str] = None  # Para tipo "futura"
    observacoes: Optional[str] = None
    criado_por: Optional[str] = None
    criado_por_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@api_router.get("/despesas-campo/{despesa_id}/comprovante")
async def get_comprovante(
    despesa_id: str,
    user: User = Depends(require_auth)
):
    despesa = await db.despesas_campo.find_one({"id": despesa_id}, {"_id": 0})
    
    if not despesa:
        raise HTTPException(status_code=404, detail="Despesa não encontrada")
    
    # Verificar permissão
    if user.role not in [UserRole.admin, UserRole.financeiro]:
        if despesa.get("usuario_id") != user.id:
            raise HTTPException(status_code=403, detail="Sem permissão")
    
    if not despesa.get("comprovante_base64"):
        raise HTTPException(status_code=404, detail="Comprovante não encontrado")
    
    return JSONResponse({
        "comprovante": despesa["comprovante_base64"]
    })

@api_router.get("/despesas-campo/estatisticas")
async def get_estatisticas_despesas(
    user: User = Depends(require_auth)
):
    query = {}
    
    # Filtrar por usuário se não for admin/financeiro
    if user.role not in [UserRole.admin, UserRole.financeiro]:
        query["usuario_id"] = user.id
    
    # Buscar todas as despesas
    despesas = await db.despesas_campo.find(query, {"_id": 0}).to_list(10000)
    
    # Calcular estatísticas
    total_despesas = len(despesas)
    total_valor = sum(d.get("valor", 0) for d in despesas)
    
    # Por status
    pendentes = [d for d in despesas if d.get("status") == "pendente"]
    aprovadas = [d for d in despesas if d.get("status") == "aprovada"]
    rejeitadas = [d for d in despesas if d.get("status") == "rejeitada"]
    
    # Por tipo
    por_tipo = {}
    for d in despesas:
        tipo = d.get("tipo", "outros")
        if tipo not in por_tipo:
            por_tipo[tipo] = {"count": 0, "total": 0}
        por_tipo[tipo]["count"] += 1
        por_tipo[tipo]["total"] += d.get("valor", 0)
    
    return JSONResponse({
        "total_despesas": total_despesas,
        "total_valor": total_valor,
        "pendentes": {
            "count": len(pendentes),
            "total": sum(d.get("valor", 0) for d in pendentes)
        },
        "aprovadas": {
            "count": len(aprovadas),
            "total": sum(d.get("valor", 0) for d in aprovadas)
        },
        "rejeitadas": {
            "count": len(rejeitadas),
            "total": sum(d.get("valor", 0) for d in rejeitadas)
        },
        "por_tipo": por_tipo
    })

@api_router.patch("/despesas-campo/{despesa_id}/aprovar")
async def aprovar_despesa(
    despesa_id: str,
    data: AprovacaoDespesa,
    user: User = Depends(require_role([UserRole.admin, UserRole.financeiro]))
):
    result = await db.despesas_campo.update_one(
        {"id": despesa_id},
        {"$set": {"status": data.status}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Despesa not found")
    
    return {"message": "Despesa atualizada"}


# ========== DASHBOARD ROUTES ==========

@api_router.get("/dashboard/kpis")
async def get_kpis(user: User = Depends(require_role([UserRole.admin, UserRole.financeiro]))):
    try:
        # Count OS by status
        total_os = await db.ordens_servico.count_documents({})
        os_abertas = await db.ordens_servico.count_documents({"status": {"$in": ["pendente", "em_deslocamento", "em_execucao", "pausada"]}})
        os_concluidas = await db.ordens_servico.count_documents({"status": "concluida"})
        
        # Mock financial data
        receita_mes = 45780.00
        despesa_mes = 28340.50
        resultado = receita_mes - despesa_mes
        
        return {
            "total_os": total_os,
            "os_abertas": os_abertas,
            "os_concluidas_mes": os_concluidas,
            "receita_mes": receita_mes,
            "despesa_mes": despesa_mes,
            "resultado": resultado
        }
    except Exception as e:
        logger.error(f"Error in get_kpis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/dashboard/os-stats")
async def get_os_stats(user: User = Depends(require_auth)):
    try:
        # Get OS count by status
        pipeline = [
            {"$group": {"_id": "$status", "count": {"$sum": 1}}}
        ]
        
        result = await db.ordens_servico.aggregate(pipeline).to_list(100)
        
        stats = {item["_id"]: item["count"] for item in result}
        
        return stats
    except Exception as e:
        logger.error(f"Error in get_os_stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ========== IMPORTAR OBRAS DO GOOGLE SHEETS ==========

@api_router.post("/importar-obras-sheets")
async def importar_obras_sheets(sheet_url: str, user: User = Depends(require_role([UserRole.admin]))):
    """Importar obras de uma planilha Google Sheets"""
    try:
        # Extrair o GID da URL se fornecido
        import re
        gid_match = re.search(r'gid=(\d+)', sheet_url)
        gid = gid_match.group(1) if gid_match else '0'
        
        # Extrair o ID da planilha
        sheet_id_match = re.search(r'/d/([a-zA-Z0-9-_]+)', sheet_url)
        if not sheet_id_match:
            raise HTTPException(status_code=400, detail="URL inválida do Google Sheets")
        
        sheet_id = sheet_id_match.group(1)
        
        # Construir URL de exportação CSV
        csv_url = f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=csv&gid={gid}"
        
        # Fazer request para obter o CSV
        async with httpx.AsyncClient() as client:
            response = await client.get(csv_url)
            if response.status_code != 200:
                raise HTTPException(status_code=400, detail="Erro ao acessar planilha. Verifique se ela está pública.")
            
            csv_content = response.text
        
        # Processar CSV
        import csv
        from io import StringIO
        
        csv_reader = csv.DictReader(StringIO(csv_content))
        obras_importadas = 0
        clientes_importados = 0
        
        for row in csv_reader:
            try:
                # Pular linhas vazias
                if not row.get('OS') or row.get('OS').strip() == '':
                    continue
                
                # Criar ou atualizar cliente
                cliente_data = {
                    'id': str(uuid.uuid4()),
                    'nome': row.get('RAZAO_SOCIAL', '').strip(),
                    'tipo': 'comercial',  # Padrão
                    'email': '',
                    'telefone': row.get('TELEFONE', '').strip(),
                    'endereco': f"{row.get('ENDERECO', '')} {row.get('NUM', '')} - {row.get('BAIRRO', '')}".strip(),
                    'cidade': row.get('CIDADE', '').strip(),
                    'latitude': None,
                    'longitude': None,
                    'created_at': datetime.now(timezone.utc).isoformat()
                }
                
                # Verificar se cliente já existe (por CNPJ ou razão social)
                cnpj = row.get('CNPJ_CPF', '').strip()
                cliente_existente = None
                if cnpj:
                    cliente_existente = await db.clientes.find_one({'cnpj': cnpj}, {'_id': 0})
                
                if not cliente_existente and cliente_data['nome']:
                    cliente_existente = await db.clientes.find_one({'nome': cliente_data['nome']}, {'_id': 0})
                
                if not cliente_existente:
                    await db.clientes.insert_one({**cliente_data, 'cnpj': cnpj})
                    cliente_id = cliente_data['id']
                    clientes_importados += 1
                else:
                    cliente_id = cliente_existente['id']
                
                # Criar obra
                obra_data = {
                    'id': row.get('OS', '').strip() or str(uuid.uuid4()),
                    'numero_os': row.get('OS', '').strip(),
                    'razao_social': row.get('RAZAO_SOCIAL', '').strip(),
                    'nome_fantasia': row.get('NOME_FANTASIA', '').strip() or row.get('RAZAO_SOCIAL', '').strip(),
                    'cnpj': cnpj,
                    'projeto': row.get('PRJ', '').strip(),
                    'bic': row.get('BIC', '').strip(),
                    'cidade': row.get('CIDADE', '').strip(),
                    'endereco': f"{row.get('ENDERECO', '')} {row.get('NUM', '')} - {row.get('BAIRRO', '')}".strip(),
                    'contato': row.get('CONTATOs', '').strip(),
                    'telefone': row.get('TELEFONE', '').strip(),
                    'email': '',
                    'data_recebimento': row.get('DATA_RECEB', '').strip() or datetime.now(timezone.utc).isoformat(),
                    'data_limite': row.get('DATA_LIMITE', '').strip() or datetime.now(timezone.utc).isoformat(),
                    'valor_orcado': float(row.get('VALOR', '0').replace(',', '.').strip() or 0),
                    'valor_faturado': float(row.get('$$$', '0').replace(',', '.').strip() or 0) if row.get('$$$', '').strip() else 0,
                    'qt_b190': float(row.get('QT_B190', '0').replace(',', '.').strip() or 0),
                    'etapas': [
                        {'nome': 'OS RECEBIDA', 'concluida': bool(row.get('RECEB_OS', '').strip()), 'data': row.get('RECEB_OS', '').strip() or None},
                        {'nome': 'DATA LIMITE', 'concluida': bool(row.get('DATA_LIMITE', '').strip()), 'data': row.get('DATA_LIMITE', '').strip() or None},
                        {'nome': 'CONTATO', 'concluida': bool(row.get('CONTATADO', '').strip()), 'data': row.get('CONTATADO', '').strip() or None},
                        {'nome': 'VISITA', 'concluida': bool(row.get('VISITA', '').strip()), 'data': row.get('VISITA', '').strip() or None},
                        {'nome': 'RGCO', 'concluida': bool(row.get('RGCO', '').strip()), 'data': row.get('RGCO', '').strip() or None},
                        {'nome': 'CROQUI', 'concluida': bool(row.get('ENVIO_CROQUI', '').strip()), 'data': row.get('ENVIO_CROQUI', '').strip() or None},
                        {'nome': 'CONSTRUIR ABRIGO', 'concluida': bool(row.get('CONST_ABRIGO', '').strip()), 'data': row.get('CONST_ABRIGO', '').strip() or None},
                        {'nome': 'LIBERAR B190', 'concluida': bool(row.get('LIBERA_B190', '').strip()), 'data': row.get('LIBERA_B190', '').strip() or None},
                        {'nome': 'ENTREGAR B190', 'concluida': bool(row.get('ENTREGA_B190', '').strip()), 'data': row.get('ENTREGA_B190', '').strip() or None},
                        {'nome': 'AGENDAR MONTAGEM', 'concluida': bool(row.get('PREV_MONT', '').strip()), 'data': row.get('PREV_MONT', '').strip() or None},
                        {'nome': 'EXECUÇÃO', 'concluida': bool(row.get('DATA_MONT', '').strip()), 'data': row.get('DATA_MONT', '').strip() or None},
                        {'nome': 'ENVIAR PASTA', 'concluida': bool(row.get('ENVIO_PASTA', '').strip()), 'data': row.get('ENVIO_PASTA', '').strip() or None},
                        {'nome': 'FATURAR', 'concluida': bool(row.get('FATURAMENTO', '').strip()), 'data': row.get('FATURAMENTO', '').strip() or None}
                    ],
                    'notas': row.get('NOTAS', '').strip(),
                    'created_at': datetime.now(timezone.utc).isoformat(),
                    'updated_at': datetime.now(timezone.utc).isoformat()
                }
                
                # Verificar se obra já existe
                obra_existente = await db.ordens_servico_obras.find_one({'numero_os': obra_data['numero_os']}, {'_id': 0})
                
                if not obra_existente:
                    await db.ordens_servico_obras.insert_one(obra_data)
                    obras_importadas += 1
                else:
                    # Atualizar obra existente
                    await db.ordens_servico_obras.update_one(
                        {'numero_os': obra_data['numero_os']},
                        {'$set': obra_data}
                    )
                    obras_importadas += 1
                    
            except Exception as e:
                logger.error(f"Erro ao importar linha: {str(e)}")
                continue
        
        return {
            'message': 'Importação concluída',
            'obras_importadas': obras_importadas,
            'clientes_importados': clientes_importados
        }
        
    except Exception as e:
        logger.error(f"Erro na importação: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ========== IMPORTAR CLIENTE DE PDF RG-CO ==========

@api_router.post("/importar-cliente-pdf")
async def importar_cliente_pdf(file: UploadFile = File(...), user: User = Depends(require_role([UserRole.admin, UserRole.vendas]))):
    """Importar cliente de PDF RG-CO.22.03 (Registro de Requisição de Projeto)"""
    try:
        # Verificar extensão do arquivo
        if not file.filename.endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Apenas arquivos .pdf são aceitos")
        
        # Extrair BIC do nome do arquivo (ex: 2511297656.01 -> BIC)
        bic = file.filename.replace('.pdf', '')
        
        # Ler arquivo PDF
        import PyPDF2
        import re
        from io import BytesIO
        
        contents = await file.read()
        pdf_reader = PyPDF2.PdfReader(BytesIO(contents))
        
        # Extrair texto de todas as páginas
        full_text = ""
        for page in pdf_reader.pages:
            full_text += page.extract_text()
        
        # Função auxiliar para extrair dados com regex
        def extract_field(pattern, text, group=1):
            match = re.search(pattern, text, re.IGNORECASE | re.MULTILINE | re.DOTALL)
            return match.group(group).strip() if match else ""
        
        # Extrair dados do cliente da seção IDENTIFICAÇÃO DO CLIENTE
        # O formato é: "Razão Social Nome Fantasia (SCC)\nWB SANTOS DE ITABUNA PAULISTA DRINKS"
        # A linha contém razão social e nome fantasia juntos, geralmente as últimas 2-3 palavras são o nome fantasia
        id_cliente_match = re.search(
            r'Razão Social\s+Nome Fantasia\s*\(SCC\)\s*\n\s*(.+?)(?=\s*\n)',
            full_text,
            re.IGNORECASE | re.MULTILINE
        )
        
        if id_cliente_match:
            linha_completa = id_cliente_match.group(1).strip()
            palavras = linha_completa.split()
            # Assumir que as últimas 2 palavras são o nome fantasia
            if len(palavras) >= 4:
                razao_social = ' '.join(palavras[:-2])
                nome_fantasia = ' '.join(palavras[-2:])
            else:
                razao_social = linha_completa
                nome_fantasia = linha_completa
        else:
            # Fallback: tentar extrair de forma simples
            razao_social = extract_field(r'IDENTIFICAÇÃO DO CLIENTE.*?Razão Social.*?\n\s*([^\n]+)', full_text)
            nome_fantasia = extract_field(r'Nome Fantasia\s*\(SCC\).*?\n\s*([^\n]+)', full_text)
        
        # Extrair CNPJ
        cnpj_cpf = extract_field(r'CNPJ\s*\n\s*([0-9]{14})', full_text)
        if cnpj_cpf and len(cnpj_cpf) == 14:
            # Formatar CNPJ: 12345678000190 -> 12.345.678/0001-90
            cnpj_cpf = f"{cnpj_cpf[:2]}.{cnpj_cpf[2:5]}.{cnpj_cpf[5:8]}/{cnpj_cpf[8:12]}-{cnpj_cpf[12:]}"
        
        # Extrair endereço da seção ENDEREÇO DA OBRA
        # Formato: "Logradouro Número do Endereço Bairro\nRUA EPINAL 188 CONCEICAO"
        endereco_match = re.search(
            r'Logradouro\s+Número do Endereço\s+Bairro\s*\n\s*([A-Z\s]+?)\s+(\d+)\s+([A-Z\s]+?)(?=\s*\n)',
            full_text,
            re.IGNORECASE | re.MULTILINE
        )
        
        if endereco_match:
            logradouro = endereco_match.group(1).strip()
            numero = endereco_match.group(2).strip()
            bairro = endereco_match.group(3).strip()
        else:
            logradouro = ""
            numero = ""
            bairro = ""
        
        # Extrair Cidade, CEP e Telefone
        # Formato: "Cidade CEP Telefone comercial\nITABUNA 45605-335 (73) 98800-7835"
        cidade_match = re.search(
            r'Cidade\s+CEP\s+Telefone comercial\s*\n\s*([A-Z\s]+?)\s+([\d-]+)\s+(\([0-9]{2}\)\s*[0-9]{4,5}-?[0-9]{4})',
            full_text,
            re.IGNORECASE | re.MULTILINE
        )
        
        if cidade_match:
            cidade = cidade_match.group(1).strip()
            cep = cidade_match.group(2).strip()
            telefone = cidade_match.group(3).strip()
        else:
            cidade = ""
            cep = ""
            telefone = ""
        
        # Extrair Email
        # Formato: "Email Nome completo\npixixica188@gmail.com WILSON..."
        email_match = re.search(
            r'Email\s+Nome completo\s*\n\s*([^\s]+@[^\s]+)',
            full_text,
            re.IGNORECASE | re.MULTILINE
        )
        email = email_match.group(1).strip() if email_match else ""
        
        endereco_completo = f"{logradouro}, {numero} - {bairro}, {cidade} - CEP: {cep}"
        
        # Extrair central (VASILHAME)
        # Formato: "VASILHAME BRANCO B190 (420LBS) 190 KG - UN 1075 GLP 2.1 1 245,000"
        # O número após "UN" e antes de "GLP" é a quantidade
        central_match = re.search(
            r'(B\d+).*?(\d+)\s*KG.*?UN\s+(\d+)\s+GLP',
            full_text,
            re.IGNORECASE
        )
        
        if central_match:
            tipo_cilindro = central_match.group(1)
            capacidade = central_match.group(2)
            qt_cilindros = central_match.group(3)
            central_info = f"{qt_cilindros} x VASILHAME {tipo_cilindro} {capacidade}KG"
        else:
            central_info = extract_field(r'VASILHAME[^)]*([B0-9]+\s+\d+\s*KG)', full_text)
        
        # Extrair kit de materiais
        kit_materiais = []
        # Buscar linhas após "KIT" que contenham "TUBO"
        kit_section = re.search(r'KIT\s*\n\s*Material Aproximado\s*\n(.*?)(?=\n[A-Z]{2,}\s|$)', full_text, re.DOTALL | re.IGNORECASE)
        if kit_section:
            kit_text = kit_section.group(1)
            # Buscar todas as linhas com TUBO
            tubo_matches = re.findall(r'(TUBO[^\n]+)\s+(\d+)', kit_text, re.IGNORECASE)
            for material_desc, quantidade in tubo_matches:
                kit_materiais.append(f"{material_desc.strip()} - {quantidade}")
        
        materiais_previstos = " | ".join(kit_materiais) if kit_materiais else central_info
        
        # Extrair data prevista
        data_prevista = extract_field(r'Data Prevista\s+Inicio de Consumo.*?\n\s*([0-9]{2}/[0-9]{2}/[0-9]{4})', full_text)
        
        # Extrair consultor
        # Formato: "31/01/2026 Bruno de Carvalho Ferreira   04/11/2025"
        # O consultor está entre duas datas
        consultor_match = re.search(
            r'(\d{2}/\d{2}/\d{4})\s+([A-Z][a-z]+(?:\s+[a-z]+)*(?:\s+[A-Z][a-z]+)+)',
            full_text,
            re.MULTILINE
        )
        consultor = consultor_match.group(2).strip() if consultor_match else ""
        
        # Montar dados do cliente
        cliente_data = {
            'bic': bic,
            'razao_social': razao_social,
            'nome_fantasia': nome_fantasia or razao_social,
            'cnpj': cnpj_cpf,
            'endereco': endereco_completo,
            'logradouro': logradouro,
            'numero': numero,
            'bairro': bairro,
            'cidade': cidade,
            'cep': cep,
            'email': email,
            'telefone': telefone,
            'central': central_info,
            'materiais_previstos': materiais_previstos,
            'data_prevista_inicio': data_prevista,
            'consultor': consultor
        }
        
        return {
            'success': True,
            'message': 'PDF processado com sucesso',
            'cliente': cliente_data
        }
        
    except Exception as e:
        logger.error(f"Erro ao processar PDF: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro ao processar PDF: {str(e)}")


# ========== IMPORTAR CLIENTES/OBRAS DE ARQUIVO XLSX ==========

@api_router.post("/importar-clientes-xlsx")
async def importar_clientes_xlsx(file: UploadFile = File(...), user: User = Depends(require_role([UserRole.admin]))):
    """Importar clientes e obras de um arquivo Excel (.xlsx)"""
    try:
        # Verificar extensão do arquivo
        if not file.filename.endswith('.xlsx'):
            raise HTTPException(status_code=400, detail="Apenas arquivos .xlsx são aceitos")
        
        # Ler arquivo Excel
        import openpyxl
        from io import BytesIO
        
        contents = await file.read()
        wb = openpyxl.load_workbook(BytesIO(contents))
        ws = wb.active
        
        # Ler headers (primeira linha)
        headers = []
        for cell in ws[1]:
            headers.append(cell.value)
        
        obras_importadas = 0
        clientes_importados = 0
        
        # Processar cada linha (pulando header)
        for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
            try:
                # Criar dicionário com os dados da linha
                row_data = {}
                for idx, header in enumerate(headers):
                    if idx < len(row):
                        row_data[header] = row[idx] if row[idx] is not None else ''
                
                # Pular linhas vazias
                if not row_data.get('OS') or str(row_data.get('OS')).strip() == '':
                    continue
                
                # Criar ou atualizar cliente
                cnpj = str(row_data.get('CNPJ_CPF', '')).strip()
                telefone = str(row_data.get('TELEFONE', '')).strip()
                endereco = f"{row_data.get('ENDERECO', '')} {row_data.get('NUM', '')} - {row_data.get('BAIRRO', '')}".strip()
                
                cliente_data = {
                    'id': str(uuid.uuid4()),
                    'nome': str(row_data.get('RAZAO_SOCIAL', '')).strip(),
                    'tipo': 'comercial',
                    'email': '',
                    'telefone': telefone,
                    'endereco': endereco,
                    'cidade': str(row_data.get('CIDADE', '')).strip(),
                    'latitude': None,
                    'longitude': None,
                    'created_at': datetime.now(timezone.utc).isoformat()
                }
                
                # Verificar se cliente já existe
                cliente_existente = None
                if cnpj:
                    cliente_existente = await db.clientes.find_one({'cnpj': cnpj}, {'_id': 0})
                
                if not cliente_existente and cliente_data['nome']:
                    cliente_existente = await db.clientes.find_one({'nome': cliente_data['nome']}, {'_id': 0})
                
                if not cliente_existente:
                    await db.clientes.insert_one({**cliente_data, 'cnpj': cnpj})
                    cliente_id = cliente_data['id']
                    clientes_importados += 1
                else:
                    cliente_id = cliente_existente['id']
                
                # Criar obra
                obra_data = {
                    'id': str(row_data.get('OS', '')).strip() or str(uuid.uuid4()),
                    'numero_os': str(row_data.get('OS', '')).strip(),
                    'razao_social': str(row_data.get('RAZAO_SOCIAL', '')).strip(),
                    'nome_fantasia': str(row_data.get('NOME_FANTASIA', '')).strip() or str(row_data.get('RAZAO_SOCIAL', '')).strip(),
                    'cnpj': cnpj,
                    'projeto': str(row_data.get('BIC', '')).strip(),
                    'bic': str(row_data.get('BIC', '')).strip(),
                    'cidade': str(row_data.get('CIDADE', '')).strip(),
                    'endereco': endereco,
                    'contato': str(row_data.get('CONTATOs', '')).strip(),
                    'telefone': telefone,
                    'email': '',
                    'data_recebimento': str(row_data.get('DATA_RECEB', '')).strip() if row_data.get('DATA_RECEB') else datetime.now(timezone.utc).isoformat(),
                    'data_limite': str(row_data.get('DATA_LIMITE', '')).strip() if row_data.get('DATA_LIMITE') else datetime.now(timezone.utc).isoformat(),
                    'valor_orcado': float(str(row_data.get('VALOR', '0')).replace(',', '.').strip() or 0),
                    'valor_faturado': 0,
                    'qt_b190': float(str(row_data.get('QT_B190', '0')).replace(',', '.').strip() or 0),
                    'etapas': [
                        {'nome': 'OS RECEBIDA', 'concluida': bool(row_data.get('RECEB_OS')), 'data': str(row_data.get('RECEB_OS', '')).strip() if row_data.get('RECEB_OS') else None},
                        {'nome': 'DATA LIMITE', 'concluida': bool(row_data.get('DATA_LIMITE')), 'data': str(row_data.get('DATA_LIMITE', '')).strip() if row_data.get('DATA_LIMITE') else None},
                        {'nome': 'CONTATO', 'concluida': bool(row_data.get('CONTATADO')), 'data': str(row_data.get('CONTATADO', '')).strip() if row_data.get('CONTATADO') else None},
                        {'nome': 'VISITA', 'concluida': bool(row_data.get('VISITA')), 'data': str(row_data.get('VISITA', '')).strip() if row_data.get('VISITA') else None},
                        {'nome': 'RGCO', 'concluida': bool(row_data.get('RGCO')), 'data': str(row_data.get('RGCO', '')).strip() if row_data.get('RGCO') else None},
                        {'nome': 'CROQUI', 'concluida': bool(row_data.get('ENVIO_CROQUI')), 'data': str(row_data.get('ENVIO_CROQUI', '')).strip() if row_data.get('ENVIO_CROQUI') else None},
                        {'nome': 'CONSTRUIR ABRIGO', 'concluida': bool(row_data.get('CONST_ABRIGO')), 'data': str(row_data.get('CONST_ABRIGO', '')).strip() if row_data.get('CONST_ABRIGO') else None},
                        {'nome': 'LIBERAR B190', 'concluida': bool(row_data.get('LIBERA_B190')), 'data': str(row_data.get('LIBERA_B190', '')).strip() if row_data.get('LIBERA_B190') else None},
                        {'nome': 'ENTREGAR B190', 'concluida': bool(row_data.get('ENTREGA_B190')), 'data': str(row_data.get('ENTREGA_B190', '')).strip() if row_data.get('ENTREGA_B190') else None},
                        {'nome': 'AGENDAR MONTAGEM', 'concluida': bool(row_data.get('PREV_MONT')), 'data': str(row_data.get('PREV_MONT', '')).strip() if row_data.get('PREV_MONT') else None},
                        {'nome': 'EXECUÇÃO', 'concluida': bool(row_data.get('DATA_MONT')), 'data': str(row_data.get('DATA_MONT', '')).strip() if row_data.get('DATA_MONT') else None},
                        {'nome': 'ENVIAR PASTA', 'concluida': bool(row_data.get('ENVIO_PASTA')), 'data': str(row_data.get('ENVIO_PASTA', '')).strip() if row_data.get('ENVIO_PASTA') else None},
                        {'nome': 'FATURAR', 'concluida': bool(row_data.get('FATURAMENTO')), 'data': str(row_data.get('FATURAMENTO', '')).strip() if row_data.get('FATURAMENTO') else None}
                    ],
                    'notas': str(row_data.get('NOTAS', '')).strip(),
                    'created_at': datetime.now(timezone.utc).isoformat(),
                    'updated_at': datetime.now(timezone.utc).isoformat()
                }
                
                # Verificar se obra já existe
                obra_existente = await db.ordens_servico_obras.find_one({'numero_os': obra_data['numero_os']}, {'_id': 0})
                
                if not obra_existente:
                    await db.ordens_servico_obras.insert_one(obra_data)
                    obras_importadas += 1
                else:
                    # Atualizar obra existente
                    await db.ordens_servico_obras.update_one(
                        {'numero_os': obra_data['numero_os']},
                        {'$set': obra_data}
                    )
                    obras_importadas += 1
                    
            except Exception as e:
                logger.error(f"Erro ao importar linha {row_idx}: {str(e)}")
                continue
        
        return {
            'message': 'Importação concluída',
            'obras_importadas': obras_importadas,
            'clientes_importados': clientes_importados
        }
        
    except Exception as e:
        logger.error(f"Erro na importação: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ========== SEED DATA ENDPOINT (DEV ONLY) ==========

@api_router.post("/seed-data")
async def seed_data():
    """Populate database with mock data"""
    # Create admin user
    admin_exists = await db.users.find_one({"email": "admin@gastech.com"})
    if not admin_exists:
        admin = User(
            email="admin@gastech.com",
            name="Administrador",
            role=UserRole.admin,
            password_hash=pwd_context.hash("admin123")
        )
        admin_dict = admin.model_dump()
        admin_dict['created_at'] = admin_dict['created_at'].isoformat()
        await db.users.insert_one(admin_dict)
    
    # Create tecnico user
    tecnico_exists = await db.users.find_one({"email": "tecnico@gastech.com"})
    if not tecnico_exists:
        tecnico = User(
            email="tecnico@gastech.com",
            name="João Silva",
            role=UserRole.tecnico,
            password_hash=pwd_context.hash("tecnico123")
        )
        tecnico_dict = tecnico.model_dump()
        tecnico_dict['created_at'] = tecnico_dict['created_at'].isoformat()
        await db.users.insert_one(tecnico_dict)
        tecnico_id = tecnico.id
    else:
        tecnico_id = tecnico_exists["id"]
    
    # Create mock clientes
    cliente_count = await db.clientes.count_documents({})
    if cliente_count == 0:
        clientes_mock = [
            Cliente(
                nome="Restaurante Bella Italia",
                tipo="comercial",
                email="contato@bellaitalia.com",
                telefone="(11) 3456-7890",
                endereco="Rua das Flores, 123 - São Paulo, SP",
                latitude=-23.561414,
                longitude=-46.656178
            ),
            Cliente(
                nome="Indústria MetalTech",
                tipo="industrial",
                email="compras@metaltech.com.br",
                telefone="(11) 4567-8901",
                endereco="Av. Industrial, 500 - Guarulhos, SP",
                latitude=-23.462472,
                longitude=-46.533415
            ),
            Cliente(
                nome="Maria Oliveira",
                tipo="residencial",
                email="maria.oliveira@email.com",
                telefone="(11) 98765-4321",
                endereco="Rua dos Jasmins, 45 - São Paulo, SP",
                latitude=-23.550520,
                longitude=-46.633308
            )
        ]
        
        for c in clientes_mock:
            doc = c.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.clientes.insert_one(doc)
    
    # Create mock OS
    os_count = await db.ordens_servico.count_documents({})
    if os_count == 0:
        cliente = await db.clientes.find_one({"nome": "Restaurante Bella Italia"}, {"_id": 0})
        if cliente:
            os_mock = [
                OrdemServico(
                    cliente_id=cliente["id"],
                    cliente_nome=cliente["nome"],
                    tipo_servico=TipoServico.instalacao,
                    descricao="Instalação de central de gás GLP para 4 botijões com regulador de pressão",
                    endereco=cliente["endereco"],
                    latitude=cliente.get("latitude"),
                    longitude=cliente.get("longitude"),
                    prioridade=Prioridade.alta,
                    tecnico_id=tecnico_id,
                    tecnico_nome="João Silva",
                    status=StatusOS.pendente,
                    data_agendamento=datetime.now(timezone.utc) + timedelta(days=2),
                    materiais_previstos="Tubulação cobre, válvulas, regulador"
                ),
                OrdemServico(
                    cliente_id=cliente["id"],
                    cliente_nome=cliente["nome"],
                    tipo_servico=TipoServico.manutencao,
                    descricao="Manutenção preventiva da central de gás",
                    endereco=cliente["endereco"],
                    latitude=cliente.get("latitude"),
                    longitude=cliente.get("longitude"),
                    prioridade=Prioridade.media,
                    tecnico_id=tecnico_id,
                    tecnico_nome="João Silva",
                    status=StatusOS.concluida,
                    data_agendamento=datetime.now(timezone.utc) - timedelta(days=5),
                    data_inicio=datetime.now(timezone.utc) - timedelta(days=5),
                    data_conclusao=datetime.now(timezone.utc) - timedelta(days=5)
                )
            ]
            
            for os in os_mock:
                doc = os.model_dump()
                for field in ['created_at', 'updated_at', 'data_agendamento', 'data_inicio', 'data_conclusao']:
                    if doc.get(field) and isinstance(doc[field], datetime):
                        doc[field] = doc[field].isoformat()
                await db.ordens_servico.insert_one(doc)
    
    return {"message": "Data seeded successfully"}


# ========== ENDPOINTS FINANCEIROS ADM ==========

@api_router.get("/despesas-administrativas")
async def get_despesas_administrativas(
    mes: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Buscar despesas administrativas, opcionalmente filtradas por mês"""
    query = {}
    if mes:
        query["mes"] = mes
    
    despesas = await db.despesas_administrativas.find(query, {"_id": 0}).to_list(1000)
    return despesas

@api_router.post("/despesas-administrativas")
async def create_despesa_administrativa(
    despesa: DespesaAdministrativa,
    user: User = Depends(require_auth)
):
    """Criar nova despesa administrativa"""
    despesa.criado_por = user.name
    despesa.criado_por_id = user.id
    
    doc = despesa.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.despesas_administrativas.insert_one(doc)
    return despesa

@api_router.put("/despesas-administrativas/{despesa_id}")
async def update_despesa_administrativa(
    despesa_id: str,
    despesa_data: dict,
    user: User = Depends(require_auth)
):
    """Atualizar despesa administrativa"""
    result = await db.despesas_administrativas.update_one(
        {"id": despesa_id},
        {"$set": despesa_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Despesa não encontrada")
    
    return {"success": True, "message": "Despesa atualizada com sucesso"}

@api_router.delete("/despesas-administrativas/{despesa_id}")
async def delete_despesa_administrativa(
    despesa_id: str,
    user: User = Depends(require_auth)
):
    """Deletar despesa administrativa"""
    result = await db.despesas_administrativas.delete_one({"id": despesa_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Despesa não encontrada")
    
    return {"success": True, "message": "Despesa deletada com sucesso"}

@api_router.get("/receitas")
async def get_receitas(
    mes: Optional[str] = None,
    tipo: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Buscar receitas, opcionalmente filtradas por mês e/ou tipo"""
    query = {}
    if mes:
        query["mes"] = mes
    if tipo:
        query["tipo"] = tipo
    
    receitas = await db.receitas.find(query, {"_id": 0}).to_list(1000)
    return receitas

@api_router.post("/receitas")
async def create_receita(
    receita: Receita,
    user: User = Depends(require_auth)
):
    """Criar nova receita"""
    receita.criado_por = user.name
    receita.criado_por_id = user.id
    
    doc = receita.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.receitas.insert_one(doc)
    return receita

@api_router.put("/receitas/{receita_id}")
async def update_receita(
    receita_id: str,
    receita_data: dict,
    user: User = Depends(require_auth)
):
    """Atualizar receita"""
    result = await db.receitas.update_one(
        {"id": receita_id},
        {"$set": receita_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Receita não encontrada")
    
    return {"success": True, "message": "Receita atualizada com sucesso"}

@api_router.delete("/receitas/{receita_id}")
async def delete_receita(
    receita_id: str,
    user: User = Depends(require_auth)
):
    """Deletar receita"""
    result = await db.receitas.delete_one({"id": receita_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Receita não encontrada")
    
    return {"success": True, "message": "Receita deletada com sucesso"}

@api_router.get("/dashboard-adm/resumo-financeiro")
async def get_resumo_financeiro(
    mes: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Obter resumo financeiro para o dashboard administrativo"""
    from datetime import datetime
    
    # Se não informou o mês, usar o mês atual
    if not mes:
        mes = datetime.now().strftime("%Y-%m")
    
    # Buscar todas as despesas do mês
    despesas = await db.despesas_administrativas.find({"mes": mes}, {"_id": 0}).to_list(1000)
    
    # Buscar receitas manuais
    receitas_recebidas = await db.receitas.find({"mes": mes, "tipo": "recebida"}, {"_id": 0}).to_list(1000)
    receitas_faturadas = await db.receitas.find({"tipo": "faturada_nao_recebida"}, {"_id": 0}).to_list(1000)
    receitas_concluidas_manual = await db.receitas.find({"tipo": "concluida_nao_faturada"}, {"_id": 0}).to_list(1000)
    receitas_futuras_manual = await db.receitas.find({"tipo": "futura"}, {"_id": 0}).to_list(1000)
    
    # Buscar obras para calcular receitas automáticas
    todas_obras = await db.clientes.find({"os_ativada": True}, {"_id": 0}).to_list(1000)
    
    # Separar obras por status
    obras_concluidas_nao_faturadas = []
    obras_futuras = []
    
    for obra in todas_obras:
        # Verificar se tem etapa EXECUÇÃO concluída
        etapas = obra.get("etapas", [])
        execucao_concluida = False
        faturamento_concluido = False
        
        for etapa in etapas:
            if etapa.get("nome") == "EXECUÇÃO" and etapa.get("concluida"):
                execucao_concluida = True
            if etapa.get("nome") == "FATURAMENTO" and etapa.get("concluida"):
                faturamento_concluido = True
        
        # Se execução concluída mas não faturado
        if execucao_concluida and not faturamento_concluido and not obra.get("data_faturamento"):
            valor_orcado = obra.get("valor_orcado", 0)
            # Garantir que é float
            if isinstance(valor_orcado, str):
                valor_orcado = float(valor_orcado) if valor_orcado else 0
            
            obras_concluidas_nao_faturadas.append({
                "id": obra.get("id"),
                "descricao": f"OS {obra.get('os')} - {obra.get('nome')}",
                "valor": valor_orcado,
                "cliente_nome": obra.get("nome"),
                "tipo": "obra_concluida"
            })
        # Se obra orçada mas EXECUÇÃO não concluída
        elif not execucao_concluida and obra.get("valor_orcado"):
            valor_orcado = obra.get("valor_orcado", 0)
            # Garantir que é float
            if isinstance(valor_orcado, str):
                valor_orcado = float(valor_orcado) if valor_orcado else 0
                
            obras_futuras.append({
                "id": obra.get("id"),
                "descricao": f"OS {obra.get('os')} - {obra.get('nome')}",
                "valor": valor_orcado,
                "cliente_nome": obra.get("nome"),
                "tipo": "obra_futura"
            })
    
    # Combinar receitas manuais com receitas automáticas das obras
    receitas_concluidas = receitas_concluidas_manual + obras_concluidas_nao_faturadas
    receitas_futuras = receitas_futuras_manual + obras_futuras
    
    # Calcular totais de despesas por categoria
    despesas_por_categoria = {}
    total_despesas = 0
    
    for despesa in despesas:
        categoria = despesa.get("categoria")
        valor = despesa.get("valor", 0)
        
        if categoria not in despesas_por_categoria:
            despesas_por_categoria[categoria] = 0
        
        despesas_por_categoria[categoria] += valor
        total_despesas += valor
    
    # Calcular totais de receitas (garantindo conversão para float)
    def safe_float(val):
        if isinstance(val, str):
            return float(val) if val else 0
        return val if val is not None else 0
    
    total_receitas_recebidas = sum(safe_float(r.get("valor", 0)) for r in receitas_recebidas)
    total_receitas_faturadas = sum(safe_float(r.get("valor", 0)) for r in receitas_faturadas)
    total_receitas_concluidas = sum(safe_float(r.get("valor", 0)) for r in receitas_concluidas)
    total_receitas_futuras = sum(safe_float(r.get("valor", 0)) for r in receitas_futuras)
    
    return {
        "mes": mes,
        "despesas": {
            "por_categoria": despesas_por_categoria,
            "total": total_despesas,
            "lista": despesas
        },
        "receitas": {
            "recebidas": {
                "total": total_receitas_recebidas,
                "lista": receitas_recebidas
            },
            "faturadas_nao_recebidas": {
                "total": total_receitas_faturadas,
                "lista": receitas_faturadas
            },
            "concluidas_nao_faturadas": {
                "total": total_receitas_concluidas,
                "lista": receitas_concluidas
            },
            "futuras": {
                "total": total_receitas_futuras,
                "lista": receitas_futuras
            }
        },
        "saldo": total_receitas_recebidas - total_despesas
    }




# ========== GESTÃO DE FROTA - ENDPOINTS ==========

# Veículos
@api_router.get("/veiculos")
async def listar_veiculos(user: User = Depends(require_auth)):
    """Listar todos os veículos"""
    veiculos = await db.veiculos.find({}, {"_id": 0}).to_list(1000)
    return veiculos

@api_router.post("/veiculos")
async def criar_veiculo(veiculo: Veiculo, user: User = Depends(require_auth)):
    """Cadastrar novo veículo"""
    if user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar se placa já existe
    existente = await db.veiculos.find_one({"placa": veiculo.placa}, {"_id": 0})
    if existente:
        raise HTTPException(status_code=400, detail="Placa já cadastrada")
    
    veiculo_dict = veiculo.model_dump()
    veiculo_dict['km_atual'] = veiculo.km_inicial
    veiculo_dict['km_ultima_troca_oleo'] = veiculo.km_inicial
    veiculo_dict['km_proxima_troca_oleo'] = veiculo.km_inicial + veiculo.km_troca_oleo
    
    # Calcular data de vencimento do licenciamento baseado no final da placa
    if veiculo.placa:
        ultimo_digito = veiculo.placa[-1]
        mes_licenciamento = {
            '1': 1, '2': 2, '3': 3, '4': 4, '5': 5,
            '6': 6, '7': 7, '8': 8, '9': 9, '0': 10
        }.get(ultimo_digito, 1)
        ano_atual = datetime.now().year
        veiculo_dict['data_vencimento_licenciamento'] = f"{ano_atual}-{mes_licenciamento:02d}-28"
    
    # Inserir no banco (isso adiciona _id automaticamente)
    result = await db.veiculos.insert_one(veiculo_dict.copy())
    
    # Buscar o documento inserido sem o _id
    veiculo_criado = await db.veiculos.find_one({"id": veiculo_dict['id']}, {"_id": 0})
    
    return {"success": True, "veiculo": veiculo_criado}

@api_router.put("/veiculos/{veiculo_id}")
async def atualizar_veiculo(veiculo_id: str, veiculo: dict, user: User = Depends(require_auth)):
    """Atualizar dados do veículo"""
    if user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.veiculos.update_one({"id": veiculo_id}, {"$set": veiculo})
    return {"success": True}

@api_router.delete("/veiculos/{veiculo_id}")
async def deletar_veiculo(veiculo_id: str, user: User = Depends(require_auth)):
    """Deletar veículo"""
    if user.role not in ['admin']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.veiculos.delete_one({"id": veiculo_id})
    return {"success": True}

# Jornadas
@api_router.get("/jornadas")
async def listar_jornadas(veiculo_id: Optional[str] = None, ativa: Optional[bool] = None, user: User = Depends(require_auth)):
    """Listar jornadas"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    if ativa is not None:
        filtro["ativa"] = ativa
    
    jornadas = await db.jornadas.find(filtro, {"_id": 0}).sort("data_inicio", -1).to_list(1000)
    return jornadas

@api_router.post("/jornadas/iniciar")
async def iniciar_jornada(data: dict, user: User = Depends(require_auth)):
    """Iniciar uma jornada (check-in do veículo)"""
    veiculo_id = data.get("veiculo_id")
    checklist = data.get("checklist")
    
    # Verificar se veículo existe e está disponível
    veiculo = await db.veiculos.find_one({"id": veiculo_id}, {"_id": 0})
    if not veiculo:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")
    
    if veiculo.get("status") == "em_uso":
        raise HTTPException(status_code=400, detail="Veículo já está em uso")
    
    # Criar jornada
    jornada = Jornada(
        veiculo_id=veiculo_id,
        veiculo_placa=veiculo['placa'],
        motorista_id=user.id,
        motorista_nome=user.name,
        km_inicial=checklist['km_inicial'],
        checklist_inicio=ChecklistJornada(**checklist)
    )
    
    jornada_dict = jornada.model_dump()
    
    # Convert datetime objects to ISO strings for database storage
    jornada_dict_db = jornada_dict.copy()
    if isinstance(jornada_dict_db.get('data_inicio'), datetime):
        jornada_dict_db['data_inicio'] = jornada_dict_db['data_inicio'].isoformat()
    if isinstance(jornada_dict_db.get('data_fim'), datetime):
        jornada_dict_db['data_fim'] = jornada_dict_db['data_fim'].isoformat()
    if isinstance(jornada_dict_db.get('created_at'), datetime):
        jornada_dict_db['created_at'] = jornada_dict_db['created_at'].isoformat()
    
    await db.jornadas.insert_one(jornada_dict_db)
    
    # Atualizar veículo
    await db.veiculos.update_one(
        {"id": veiculo_id},
        {"$set": {
            "status": "em_uso",
            "motorista_atual_id": user.id,
            "motorista_atual_nome": user.name,
            "jornada_ativa_id": jornada.id
        }}
    )
    
    # Return the jornada with proper serialization
    return jornada

@api_router.post("/jornadas/{jornada_id}/finalizar")
async def finalizar_jornada(jornada_id: str, data: dict, user: User = Depends(require_auth)):
    """Finalizar uma jornada (check-out do veículo)"""
    km_final = data.get("km_final")
    ocorrencias = data.get("ocorrencias", "")
    
    jornada = await db.jornadas.find_one({"id": jornada_id}, {"_id": 0})
    if not jornada:
        raise HTTPException(status_code=404, detail="Jornada não encontrada")
    
    if jornada['motorista_id'] != user.id and user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    km_rodados = km_final - jornada['km_inicial']
    tem_ocorrencia_anormal = bool(ocorrencias and any(palavra in ocorrencias.lower() for palavra in ['problema', 'defeito', 'multa', 'acidente', 'pneu']))
    
    # Atualizar jornada
    await db.jornadas.update_one(
        {"id": jornada_id},
        {"$set": {
            "data_fim": datetime.now(timezone.utc).isoformat(),
            "km_final": km_final,
            "km_rodados": km_rodados,
            "ocorrencias": ocorrencias,
            "tem_ocorrencia_anormal": tem_ocorrencia_anormal,
            "ativa": False
        }}
    )
    
    # Atualizar veículo
    veiculo_update = {
        "status": "disponivel",
        "motorista_atual_id": None,
        "motorista_atual_nome": None,
        "jornada_ativa_id": None,
        "km_atual": km_final
    }
    
    if tem_ocorrencia_anormal:
        veiculo_update["tem_alerta"] = True
        veiculo_update["alerta_tipo"] = "ocorrencia"
        veiculo_update["alerta_descricao"] = f"Ocorrência relatada: {ocorrencias[:100]}"
    
    await db.veiculos.update_one({"id": jornada['veiculo_id']}, {"$set": veiculo_update})
    
    return {"success": True}

@api_router.post("/jornadas/{jornada_id}/localizacao")
async def atualizar_localizacao(jornada_id: str, data: dict, user: User = Depends(require_auth)):
    """Atualizar localização em tempo real durante a jornada"""
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    
    localizacao = {
        "lat": latitude,
        "lng": longitude,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    await db.jornadas.update_one(
        {"id": jornada_id},
        {"$push": {"localizacoes": localizacao}}
    )
    
    return {"success": True}

# Despesas de Viagem
@api_router.post("/despesas-viagem")
async def criar_despesa_viagem(despesa: DespesaViagem, user: User = Depends(require_auth)):
    """Registrar despesa de viagem"""
    # Buscar configurações
    config = await db.configuracao_frota.find_one({"id": "config_frota"}, {"_id": 0})
    if not config:
        config = ConfiguracaoFrota().model_dump()
    
    # Verificar extrapolação
    alerta = False
    percentual_extra = 0
    
    if despesa.tipo == TipoDespesaViagem.alimentacao:
        limite = config['limite_alimentacao']
        if despesa.valor > limite * (1 + config['alerta_extrapolacao_percentual']/100):
            alerta = True
            percentual_extra = ((despesa.valor / limite) - 1) * 100
    
    elif despesa.tipo == TipoDespesaViagem.hospedagem:
        limite = config['limite_hospedagem']
        if despesa.valor > limite * (1 + config['alerta_extrapolacao_percentual']/100):
            alerta = True
            percentual_extra = ((despesa.valor / limite) - 1) * 100
    
    elif despesa.tipo == TipoDespesaViagem.combustivel:
        # Calcular km/l
        if despesa.km_odometro and despesa.litros_abastecidos:
            # Buscar último abastecimento para calcular km rodados
            ultima_despesa = await db.despesas_viagem.find_one(
                {"veiculo_id": despesa.veiculo_id, "tipo": "combustivel"},
                {"_id": 0},
                sort=[("km_odometro", -1)]
            )
            
            if ultima_despesa and ultima_despesa.get('km_odometro'):
                km_rodados = despesa.km_odometro - ultima_despesa['km_odometro']
                km_por_litro = km_rodados / despesa.litros_abastecidos
                
                km_esperado = config['km_por_litro_esperado']
                if km_por_litro < km_esperado * (1 - config['alerta_extrapolacao_percentual']/100):
                    alerta = True
                    percentual_extra = ((km_esperado / km_por_litro) - 1) * 100
    
    despesa_dict = despesa.model_dump()
    despesa_dict['alerta_extrapolacao'] = alerta
    despesa_dict['percentual_extrapolacao'] = percentual_extra if alerta else None
    
    # Convert datetime objects to ISO strings for database storage
    despesa_dict_db = despesa_dict.copy()
    if isinstance(despesa_dict_db.get('data'), datetime):
        despesa_dict_db['data'] = despesa_dict_db['data'].isoformat()
    if isinstance(despesa_dict_db.get('created_at'), datetime):
        despesa_dict_db['created_at'] = despesa_dict_db['created_at'].isoformat()
    
    await db.despesas_viagem.insert_one(despesa_dict_db)
    
    return despesa

@api_router.get("/despesas-viagem")
async def listar_despesas_viagem(jornada_id: Optional[str] = None, veiculo_id: Optional[str] = None, user: User = Depends(require_auth)):
    """Listar despesas de viagem"""
    filtro = {}
    if jornada_id:
        filtro["jornada_id"] = jornada_id
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    
    despesas = await db.despesas_viagem.find(filtro, {"_id": 0}).sort("data", -1).to_list(1000)
    return despesas

# Multas
@api_router.post("/multas")
async def registrar_multa(multa: Multa, user: User = Depends(require_auth)):
    """Registrar multa"""
    if user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    multa_dict = multa.model_dump()
    await db.multas.insert_one(multa_dict)
    
    # Atualizar veículo com alerta
    await db.veiculos.update_one(
        {"id": multa.veiculo_id},
        {"$set": {
            "tem_alerta": True,
            "alerta_tipo": "multa",
            "alerta_descricao": f"Multa de R$ {multa.valor:.2f} - {multa.descricao_infracao}"
        }}
    )
    
    return {"success": True, "multa": multa_dict}

@api_router.get("/multas")
async def listar_multas(veiculo_id: Optional[str] = None, motorista_id: Optional[str] = None, paga: Optional[bool] = None, user: User = Depends(require_auth)):
    """Listar multas"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    if motorista_id:
        filtro["motorista_id"] = motorista_id
    if paga is not None:
        filtro["paga"] = paga
    
    multas = await db.multas.find(filtro, {"_id": 0}).sort("data_infracao", -1).to_list(1000)
    return multas

@api_router.put("/multas/{multa_id}/pagar")
async def pagar_multa(multa_id: str, data: dict, user: User = Depends(require_auth)):
    """Marcar multa como paga"""
    if user.role not in ['admin', 'supervisor', 'financeiro']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.multas.update_one(
        {"id": multa_id},
        {"$set": {
            "paga": True,
            "comprovante_pagamento_url": data.get("comprovante_url")
        }}
    )
    
    return {"success": True}

# Manutenções
@api_router.post("/manutencoes")
async def registrar_manutencao(manutencao: ManutencaoVeiculo, user: User = Depends(require_auth)):
    """Registrar manutenção de veículo"""
    manutencao_dict = manutencao.model_dump()
    await db.manutencoes.insert_one(manutencao_dict)
    
    # Se for troca de óleo, atualizar veículo
    if manutencao.tipo == "troca_oleo":
        config = await db.configuracao_frota.find_one({"id": "config_frota"}, {"_id": 0})
        km_troca = config.get('km_troca_oleo', 10000) if config else 10000
        
        await db.veiculos.update_one(
            {"id": manutencao.veiculo_id},
            {"$set": {
                "km_ultima_troca_oleo": manutencao.km_realizada,
                "km_proxima_troca_oleo": manutencao.km_realizada + km_troca,
                "tem_alerta": False,
                "alerta_tipo": None,
                "alerta_descricao": None
            }}
        )
    
    return {"success": True, "manutencao": manutencao_dict}

@api_router.get("/manutencoes")
async def listar_manutencoes(veiculo_id: Optional[str] = None, user: User = Depends(require_auth)):
    """Listar manutenções"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    
    manutencoes = await db.manutencoes.find(filtro, {"_id": 0}).sort("data", -1).to_list(1000)
    return manutencoes

# Configurações da Frota
@api_router.get("/configuracao-frota")
async def obter_configuracao_frota(user: User = Depends(require_auth)):
    """Obter configurações da frota"""
    config = await db.configuracao_frota.find_one({"id": "config_frota"}, {"_id": 0})
    if not config:
        config = ConfiguracaoFrota().model_dump()
        await db.configuracao_frota.insert_one(config)
    return config

@api_router.put("/configuracao-frota")
async def atualizar_configuracao_frota(config: ConfiguracaoFrota, user: User = Depends(require_auth)):
    """Atualizar configurações da frota"""
    if user.role not in ['admin']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    config_dict = config.model_dump()
    config_dict['updated_at'] = datetime.now(timezone.utc)
    
    await db.configuracao_frota.update_one(
        {"id": "config_frota"},
        {"$set": config_dict},
        upsert=True
    )
    
    return {"success": True, "config": config_dict}

# Funcionários (ANTIGO - Deprecado - usar endpoints do módulo RH)
# @api_router.get("/funcionarios")
# async def listar_funcionarios(user: User = Depends(require_auth)):
#     """Listar funcionários"""
#     funcionarios = await db.funcionarios.find({}, {"_id": 0}).to_list(1000)
#     return funcionarios

# @api_router.post("/funcionarios")
# async def criar_funcionario(funcionario: Funcionario, user: User = Depends(require_auth)):
#     """Cadastrar funcionário"""
#     if user.role not in ['admin', 'rh']:
#         raise HTTPException(status_code=403, detail="Sem permissão")
#     
#     funcionario_dict = funcionario.model_dump()
#     await db.funcionarios.insert_one(funcionario_dict)
#     
#     return {"success": True, "funcionario": funcionario_dict}

# @api_router.put("/funcionarios/{funcionario_id}")
# async def atualizar_funcionario(funcionario_id: str, funcionario: dict, user: User = Depends(require_auth)):
#     """Atualizar dados do funcionário"""
#     if user.role not in ['admin', 'rh']:
#         raise HTTPException(status_code=403, detail="Sem permissão")
#     
#     await db.funcionarios.update_one({"id": funcionario_id}, {"$set": funcionario})
#     return {"success": True}

# Dashboard de Frota
@api_router.get("/dashboard-frota")
async def dashboard_frota(user: User = Depends(require_auth)):
    """Dashboard com alertas e resumo da frota"""
    # Veículos com alerta
    veiculos_alerta = await db.veiculos.find({"tem_alerta": True}, {"_id": 0}).to_list(100)
    
    # Veículos próximos da troca de óleo
    config = await db.configuracao_frota.find_one({"id": "config_frota"}, {"_id": 0})
    km_alerta = config.get('km_alerta_troca_oleo', 1000) if config else 1000
    
    veiculos = await db.veiculos.find({}, {"_id": 0}).to_list(1000)
    veiculos_troca_oleo = [
        v for v in veiculos 
        if (v.get('km_proxima_troca_oleo', 0) - v.get('km_atual', 0)) <= km_alerta
    ]
    
    # Licenciamentos próximos do vencimento
    dias_alerta = config.get('dias_alerta_licenciamento', 30) if config else 30
    data_hoje = datetime.now().date()
    data_limite = data_hoje + timedelta(days=dias_alerta)
    
    veiculos_licenciamento = []
    for v in veiculos:
        if v.get('data_vencimento_licenciamento') and not v.get('licenciamento_pago'):
            data_venc = datetime.strptime(v['data_vencimento_licenciamento'], '%Y-%m-%d').date()
            if data_venc <= data_limite:
                v['dias_restantes'] = (data_venc - data_hoje).days
                veiculos_licenciamento.append(v)
    
    # Multas não pagas
    multas_pendentes = await db.multas.find({"paga": False}, {"_id": 0}).to_list(100)
    
    # Despesas com alerta
    despesas_alerta = await db.despesas_viagem.find({"alerta_extrapolacao": True}, {"_id": 0}).sort("data", -1).limit(20).to_list(20)
    
    # Resumo
    total_veiculos = len(veiculos)
    veiculos_em_uso = len([v for v in veiculos if v.get('status') == 'em_uso'])
    veiculos_disponiveis = len([v for v in veiculos if v.get('status') == 'disponivel'])
    veiculos_manutencao = len([v for v in veiculos if v.get('status') == 'manutencao'])
    
    return {
        "resumo": {
            "total_veiculos": total_veiculos,
            "em_uso": veiculos_em_uso,
            "disponiveis": veiculos_disponiveis,
            "em_manutencao": veiculos_manutencao
        },
        "alertas": {
            "veiculos_com_ocorrencia": veiculos_alerta,
            "veiculos_troca_oleo": veiculos_troca_oleo,
            "veiculos_licenciamento": veiculos_licenciamento,
            "multas_pendentes": multas_pendentes,
            "despesas_extrapoladas": despesas_alerta
        }
    }

# ========== OFICINAS ==========

@api_router.get("/oficinas")
async def listar_oficinas(ativa: Optional[bool] = None, user: User = Depends(require_auth)):
    """Listar oficinas cadastradas"""
    filtro = {}
    if ativa is not None:
        filtro["ativa"] = ativa
    
    oficinas = await db.oficinas.find(filtro, {"_id": 0}).to_list(1000)
    return oficinas

@api_router.post("/oficinas")
async def criar_oficina(oficina: Oficina, user: User = Depends(require_auth)):
    """Cadastrar nova oficina"""
    if user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    oficina_dict = oficina.model_dump()
    await db.oficinas.insert_one(oficina_dict)
    
    oficina_criada = await db.oficinas.find_one({"id": oficina.id}, {"_id": 0})
    return {"success": True, "oficina": oficina_criada}

@api_router.put("/oficinas/{oficina_id}")
async def atualizar_oficina(oficina_id: str, oficina_data: dict, user: User = Depends(require_auth)):
    """Atualizar dados da oficina"""
    if user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    oficina_data['updated_at'] = datetime.now(timezone.utc)
    await db.oficinas.update_one({"id": oficina_id}, {"$set": oficina_data})
    return {"success": True}

@api_router.delete("/oficinas/{oficina_id}")
async def deletar_oficina(oficina_id: str, user: User = Depends(require_auth)):
    """Deletar oficina"""
    if user.role not in ['admin']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.oficinas.delete_one({"id": oficina_id})
    return {"success": True}

# ========== ABASTECIMENTOS ==========

@api_router.get("/abastecimentos")
async def listar_abastecimentos(
    veiculo_id: Optional[str] = None,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar abastecimentos com filtros"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    if data_inicio and data_fim:
        filtro["data_hora"] = {
            "$gte": datetime.fromisoformat(data_inicio),
            "$lte": datetime.fromisoformat(data_fim)
        }
    
    abastecimentos = await db.abastecimentos.find(filtro, {"_id": 0}).sort("data_hora", -1).to_list(1000)
    return abastecimentos

@api_router.post("/abastecimentos")
async def registrar_abastecimento(abastecimento: Abastecimento, user: User = Depends(require_auth)):
    """Registrar novo abastecimento e calcular consumo"""
    # Buscar último abastecimento do veículo
    ultimo_abast = await db.abastecimentos.find_one(
        {"veiculo_id": abastecimento.veiculo_id},
        {"_id": 0},
        sort=[("km_odometro", -1)]
    )
    
    # Calcular consumo se houver abastecimento anterior
    if ultimo_abast and abastecimento.tanque_completo:
        km_rodados = abastecimento.km_odometro - ultimo_abast.get('km_odometro', 0)
        if km_rodados > 0:
            abastecimento.km_desde_ultimo = km_rodados
            abastecimento.consumo_km_l = km_rodados / abastecimento.quantidade_litros
            abastecimento.custo_por_km = abastecimento.valor_total / km_rodados
    
    abast_dict = abastecimento.model_dump()
    abast_dict['data_hora'] = abast_dict['data_hora'].isoformat()
    await db.abastecimentos.insert_one(abast_dict)
    
    # Atualizar km_atual do veículo
    await db.veiculos.update_one(
        {"id": abastecimento.veiculo_id},
        {"$set": {"km_atual": abastecimento.km_odometro, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Recalcular consumo médio do veículo (últimos 10 abastecimentos)
    ultimos_abast = await db.abastecimentos.find(
        {"veiculo_id": abastecimento.veiculo_id, "consumo_km_l": {"$ne": None}},
        {"_id": 0}
    ).sort("data_hora", -1).limit(10).to_list(10)
    
    if ultimos_abast:
        consumo_medio = sum(a.get('consumo_km_l', 0) for a in ultimos_abast) / len(ultimos_abast)
        custo_medio = sum(a.get('custo_por_km', 0) for a in ultimos_abast) / len(ultimos_abast)
        await db.veiculos.update_one(
            {"id": abastecimento.veiculo_id},
            {"$set": {
                "consumo_medio_km_l": round(consumo_medio, 2),
                "custo_medio_por_km": round(custo_medio, 2)
            }}
        )
    
    abast_criado = await db.abastecimentos.find_one({"id": abastecimento.id}, {"_id": 0})
    return {"success": True, "abastecimento": abast_criado}

@api_router.get("/abastecimentos/veiculo/{veiculo_id}/consumo")
async def relatorio_consumo_veiculo(
    veiculo_id: str,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Relatório de consumo de um veículo específico"""
    filtro = {"veiculo_id": veiculo_id, "consumo_km_l": {"$ne": None}}
    
    if data_inicio and data_fim:
        filtro["data_hora"] = {
            "$gte": datetime.fromisoformat(data_inicio),
            "$lte": datetime.fromisoformat(data_fim)
        }
    
    abastecimentos = await db.abastecimentos.find(filtro, {"_id": 0}).sort("data_hora", 1).to_list(1000)
    
    if not abastecimentos:
        return {
            "veiculo_id": veiculo_id,
            "total_abastecimentos": 0,
            "consumo_medio": 0,
            "total_litros": 0,
            "total_gasto": 0,
            "km_percorridos": 0,
            "custo_medio_por_km": 0,
            "abastecimentos": []
        }
    
    total_litros = sum(a.get('quantidade_litros', 0) for a in abastecimentos)
    total_gasto = sum(a.get('valor_total', 0) for a in abastecimentos)
    km_percorridos = sum(a.get('km_desde_ultimo', 0) for a in abastecimentos if a.get('km_desde_ultimo'))
    consumos = [a.get('consumo_km_l') for a in abastecimentos if a.get('consumo_km_l')]
    consumo_medio = sum(consumos) / len(consumos) if consumos else 0
    custo_medio = total_gasto / km_percorridos if km_percorridos > 0 else 0
    
    return {
        "veiculo_id": veiculo_id,
        "total_abastecimentos": len(abastecimentos),
        "consumo_medio": round(consumo_medio, 2),
        "total_litros": round(total_litros, 2),
        "total_gasto": round(total_gasto, 2),
        "km_percorridos": round(km_percorridos, 2),
        "custo_medio_por_km": round(custo_medio, 2),
        "abastecimentos": abastecimentos
    }

# ========== VIAGENS ==========

@api_router.get("/viagens")
async def listar_viagens(
    veiculo_id: Optional[str] = None,
    equipe_id: Optional[str] = None,
    finalizada: Optional[bool] = None,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar viagens com filtros"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    if equipe_id:
        filtro["equipe_id"] = equipe_id
    if finalizada is not None:
        filtro["finalizada"] = finalizada
    if data_inicio and data_fim:
        filtro["data_hora_saida"] = {
            "$gte": datetime.fromisoformat(data_inicio),
            "$lte": datetime.fromisoformat(data_fim)
        }
    
    viagens = await db.viagens.find(filtro, {"_id": 0}).sort("data_hora_saida", -1).to_list(1000)
    return viagens

@api_router.post("/viagens")
async def criar_viagem(viagem: Viagem, user: User = Depends(require_auth)):
    """Registrar nova viagem"""
    viagem_dict = viagem.model_dump()
    viagem_dict['data_hora_saida'] = viagem_dict['data_hora_saida'].isoformat()
    if viagem_dict.get('data_hora_retorno'):
        viagem_dict['data_hora_retorno'] = viagem_dict['data_hora_retorno'].isoformat()
    
    await db.viagens.insert_one(viagem_dict)
    
    viagem_criada = await db.viagens.find_one({"id": viagem.id}, {"_id": 0})
    return {"success": True, "viagem": viagem_criada}

@api_router.put("/viagens/{viagem_id}/finalizar")
async def finalizar_viagem(
    viagem_id: str,
    dados_finalizacao: dict,
    user: User = Depends(require_auth)
):
    """Finalizar viagem com km de chegada e custos"""
    viagem = await db.viagens.find_one({"id": viagem_id}, {"_id": 0})
    if not viagem:
        raise HTTPException(status_code=404, detail="Viagem não encontrada")
    
    if viagem.get('finalizada'):
        raise HTTPException(status_code=400, detail="Viagem já finalizada")
    
    km_chegada = dados_finalizacao.get('km_chegada')
    if not km_chegada:
        raise HTTPException(status_code=400, detail="km_chegada é obrigatório")
    
    km_percorridos = km_chegada - viagem.get('km_saida', 0)
    
    update_data = {
        "data_hora_retorno": datetime.now(timezone.utc).isoformat(),
        "km_chegada": km_chegada,
        "km_percorridos": km_percorridos,
        "finalizada": True,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        **{k: v for k, v in dados_finalizacao.items() if k not in ['km_chegada']}
    }
    
    # Calcular valor total se houver custos
    valor_total = sum([
        update_data.get('valor_pedagios', 0) or 0,
        update_data.get('valor_combustivel', 0) or 0,
        update_data.get('valor_alimentacao', 0) or 0,
        update_data.get('valor_hospedagem', 0) or 0,
        update_data.get('valor_outros', 0) or 0
    ])
    update_data['valor_total'] = valor_total
    
    await db.viagens.update_one({"id": viagem_id}, {"$set": update_data})
    
    # Atualizar km do veículo
    await db.veiculos.update_one(
        {"id": viagem.get('veiculo_id')},
        {"$set": {"km_atual": km_chegada, "updated_at": datetime.now(timezone.utc)}}
    )
    
    viagem_atualizada = await db.viagens.find_one({"id": viagem_id}, {"_id": 0})
    return {"success": True, "viagem": viagem_atualizada}

@api_router.get("/viagens/{viagem_id}")
async def obter_viagem(viagem_id: str, user: User = Depends(require_auth)):
    """Obter detalhes completos de uma viagem"""
    viagem = await db.viagens.find_one({"id": viagem_id}, {"_id": 0})
    if not viagem:
        raise HTTPException(status_code=404, detail="Viagem não encontrada")
    
    # Buscar despesas vinculadas
    despesas = await db.despesas_viagem.find(
        {"viagem_id": viagem_id},
        {"_id": 0}
    ).to_list(1000)
    
    viagem['despesas'] = despesas
    return viagem

# ========== MANUTENÇÕES EXPANDIDAS ==========

@api_router.get("/manutencoes")
async def listar_manutencoes(
    veiculo_id: Optional[str] = None,
    tipo: Optional[str] = None,
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar manutenções com filtros"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    if tipo:
        filtro["tipo"] = tipo
    if data_inicio and data_fim:
        filtro["data_manutencao"] = {"$gte": data_inicio, "$lte": data_fim}
    
    manutencoes = await db.manutencoes.find(filtro, {"_id": 0}).sort("data_manutencao", -1).to_list(1000)
    return manutencoes

@api_router.post("/manutencoes")
async def registrar_manutencao(manutencao: ManutencaoVeiculo, user: User = Depends(require_auth)):
    """Registrar nova manutenção"""
    if user.role not in ['admin', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    manut_dict = manutencao.model_dump()
    await db.manutencoes.insert_one(manut_dict)
    
    # Atualizar km do veículo se necessário
    await db.veiculos.update_one(
        {"id": manutencao.veiculo_id},
        {"$set": {"km_atual": manutencao.km_veiculo, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Se for troca de óleo, atualizar controles
    if manutencao.tipo == "troca_oleo":
        config = await db.configuracao_frota.find_one({"id": "config_frota"}, {"_id": 0})
        km_troca = config.get('km_troca_oleo', 10000) if config else 10000
        
        await db.veiculos.update_one(
            {"id": manutencao.veiculo_id},
            {"$set": {
                "km_ultima_troca_oleo": manutencao.km_veiculo,
                "km_proxima_troca_oleo": manutencao.km_veiculo + km_troca
            }}
        )
    
    manut_criada = await db.manutencoes.find_one({"id": manutencao.id}, {"_id": 0})
    return {"success": True, "manutencao": manut_criada}

@api_router.get("/manutencoes/agenda")
async def agenda_manutencoes(user: User = Depends(require_auth)):
    """Agenda de próximas manutenções e revisões"""
    config = await db.configuracao_frota.find_one({"id": "config_frota"}, {"_id": 0})
    km_alerta = config.get('km_alerta_troca_oleo', 1000) if config else 1000
    
    veiculos = await db.veiculos.find({"ativo": True}, {"_id": 0}).to_list(1000)
    
    agenda = []
    data_hoje = datetime.now().date()
    
    for veiculo in veiculos:
        # Troca de óleo
        km_faltante_oleo = veiculo.get('km_proxima_troca_oleo', 0) - veiculo.get('km_atual', 0)
        if km_faltante_oleo <= km_alerta:
            agenda.append({
                "veiculo_id": veiculo.get('id'),
                "veiculo_placa": veiculo.get('placa'),
                "tipo": "troca_oleo",
                "urgencia": "urgente" if km_faltante_oleo <= 0 else "proximo",
                "km_faltante": km_faltante_oleo,
                "descricao": f"Troca de óleo em {km_faltante_oleo} km"
            })
        
        # Próxima revisão por km
        if veiculo.get('km_proxima_revisao'):
            km_faltante_revisao = veiculo['km_proxima_revisao'] - veiculo.get('km_atual', 0)
            if km_faltante_revisao <= 2000:  # Alertar com 2000km de antecedência
                agenda.append({
                    "veiculo_id": veiculo.get('id'),
                    "veiculo_placa": veiculo.get('placa'),
                    "tipo": "revisao_periodica",
                    "urgencia": "urgente" if km_faltante_revisao <= 0 else "proximo",
                    "km_faltante": km_faltante_revisao,
                    "descricao": f"Revisão periódica em {km_faltante_revisao} km"
                })
    
    # Ordenar por urgência e km
    agenda.sort(key=lambda x: (x['urgencia'] != 'urgente', x.get('km_faltante', 99999)))
    
    return {"agenda": agenda, "total": len(agenda)}

# ========== MULTAS EXPANDIDAS ==========

@api_router.get("/multas")
async def listar_multas(
    veiculo_id: Optional[str] = None,
    motorista_id: Optional[str] = None,
    situacao: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar multas com filtros"""
    filtro = {}
    if veiculo_id:
        filtro["veiculo_id"] = veiculo_id
    if motorista_id:
        filtro["motorista_id"] = motorista_id
    if situacao:
        filtro["situacao"] = situacao
    
    multas = await db.multas.find(filtro, {"_id": 0}).sort("data_infracao", -1).to_list(1000)
    return multas

@api_router.put("/multas/{multa_id}/pagar")
async def pagar_multa(
    multa_id: str,
    dados_pagamento: dict,
    user: User = Depends(require_auth)
):
    """Registrar pagamento de multa"""
    if user.role not in ['admin', 'financeiro']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {
        "situacao": "paga",
        "data_pagamento": dados_pagamento.get('data_pagamento', datetime.now().strftime('%Y-%m-%d')),
        "valor_pago": dados_pagamento.get('valor_pago'),
        "comprovante_pagamento_url": dados_pagamento.get('comprovante_url'),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.multas.update_one({"id": multa_id}, {"$set": update_data})
    
    multa_atualizada = await db.multas.find_one({"id": multa_id}, {"_id": 0})
    return {"success": True, "multa": multa_atualizada}

# ========== RELATÓRIOS DA FROTA ==========

@api_router.get("/relatorios/frota/custos")
async def relatorio_custos_frota(
    mes: Optional[str] = None,
    ano: Optional[int] = None,
    user: User = Depends(require_auth)
):
    """Relatório de custos totais da frota"""
    if not ano:
        ano = datetime.now().year
    if not mes:
        mes = f"{datetime.now().month:02d}"
    
    periodo_inicio = f"{ano}-{mes}-01"
    periodo_fim = f"{ano}-{mes}-31"
    
    # Combustível
    abastecimentos = await db.abastecimentos.find({
        "data_hora": {
            "$gte": datetime.fromisoformat(periodo_inicio),
            "$lte": datetime.fromisoformat(periodo_fim)
        }
    }, {"_id": 0}).to_list(10000)
    custo_combustivel = sum(a.get('valor_total', 0) for a in abastecimentos)
    
    # Manutenções
    manutencoes = await db.manutencoes.find({
        "data_manutencao": {"$gte": periodo_inicio, "$lte": periodo_fim}
    }, {"_id": 0}).to_list(10000)
    custo_manutencao = sum(m.get('valor_total', 0) or 0 for m in manutencoes)
    
    # Multas pagas no período
    multas = await db.multas.find({
        "data_pagamento": {"$gte": periodo_inicio, "$lte": periodo_fim}
    }, {"_id": 0}).to_list(10000)
    custo_multas = sum(m.get('valor_pago', 0) or 0 for m in multas)
    
    # Outras despesas
    despesas = await db.despesas_viagem.find({
        "data": {
            "$gte": datetime.fromisoformat(periodo_inicio),
            "$lte": datetime.fromisoformat(periodo_fim)
        }
    }, {"_id": 0}).to_list(10000)
    custo_outras_despesas = sum(d.get('valor', 0) for d in despesas)
    
    # Total de km rodados no período
    viagens = await db.viagens.find({
        "data_hora_saida": {
            "$gte": datetime.fromisoformat(periodo_inicio),
            "$lte": datetime.fromisoformat(periodo_fim)
        },
        "finalizada": True
    }, {"_id": 0}).to_list(10000)
    km_total_periodo = sum(v.get('km_percorridos', 0) or 0 for v in viagens)
    
    custo_total = custo_combustivel + custo_manutencao + custo_multas + custo_outras_despesas
    custo_por_km = custo_total / km_total_periodo if km_total_periodo > 0 else 0
    
    return {
        "periodo": f"{mes}/{ano}",
        "custos": {
            "combustivel": round(custo_combustivel, 2),
            "manutencao": round(custo_manutencao, 2),
            "multas": round(custo_multas, 2),
            "outras_despesas": round(custo_outras_despesas, 2),
            "total": round(custo_total, 2)
        },
        "km_total_periodo": round(km_total_periodo, 2),
        "custo_por_km": round(custo_por_km, 2),
        "total_abastecimentos": len(abastecimentos),
        "total_manutencoes": len(manutencoes),
        "total_multas": len(multas)
    }

@api_router.get("/relatorios/frota/consumo-comparativo")
async def relatorio_consumo_comparativo(user: User = Depends(require_auth)):
    """Relatório comparativo de consumo entre veículos"""
    veiculos = await db.veiculos.find({"ativo": True}, {"_id": 0}).to_list(1000)
    
    relatorio = []
    for veiculo in veiculos:
        # Buscar últimos abastecimentos
        abastecimentos = await db.abastecimentos.find(
            {"veiculo_id": veiculo.get('id'), "consumo_km_l": {"$ne": None}},
            {"_id": 0}
        ).sort("data_hora", -1).limit(10).to_list(10)
        
        if abastecimentos:
            consumo_medio = sum(a.get('consumo_km_l', 0) for a in abastecimentos) / len(abastecimentos)
            custo_medio_km = sum(a.get('custo_por_km', 0) for a in abastecimentos) / len(abastecimentos)
            
            relatorio.append({
                "veiculo_id": veiculo.get('id'),
                "placa": veiculo.get('placa'),
                "modelo": veiculo.get('modelo'),
                "tipo": veiculo.get('tipo'),
                "consumo_medio_km_l": round(consumo_medio, 2),
                "custo_medio_por_km": round(custo_medio_km, 2),
                "equipe": veiculo.get('equipe_nome'),
                "km_atual": veiculo.get('km_atual', 0)
            })
    
    # Ordenar por pior consumo (menor km/l)
    relatorio.sort(key=lambda x: x.get('consumo_medio_km_l', 0))
    
    return {"veiculos": relatorio, "total": len(relatorio)}


# Include the router in the main app


# ========== GESTÃO DE RH - ENDPOINTS ==========

# ===== CARGOS (FO05) =====
@api_router.get("/cargos")
async def listar_cargos(ativo: Optional[bool] = None, user: User = Depends(require_auth)):
    """Listar descrições de cargo"""
    filtro = {}
    if ativo is not None:
        filtro["ativo"] = ativo
    
    cargos = await db.cargos.find(filtro, {"_id": 0}).to_list(1000)
    return cargos

@api_router.post("/cargos")
async def criar_cargo(cargo: DescricaoCargo, user: User = Depends(require_auth)):
    """Criar nova descrição de cargo (FO05)"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar se código já existe
    existente = await db.cargos.find_one({"codigo": cargo.codigo}, {"_id": 0})
    if existente:
        raise HTTPException(status_code=400, detail="Código de cargo já existe")
    
    cargo_dict = cargo.model_dump()
    await db.cargos.insert_one(cargo_dict)
    
    cargo_criado = await db.cargos.find_one({"id": cargo.id}, {"_id": 0})
    return {"success": True, "cargo": cargo_criado}

@api_router.get("/cargos/{cargo_id}")
async def obter_cargo(cargo_id: str, user: User = Depends(require_auth)):
    """Obter detalhes de um cargo"""
    cargo = await db.cargos.find_one({"id": cargo_id}, {"_id": 0})
    if not cargo:
        raise HTTPException(status_code=404, detail="Cargo não encontrado")
    return cargo

@api_router.put("/cargos/{cargo_id}")
async def atualizar_cargo(cargo_id: str, cargo: dict, user: User = Depends(require_auth)):
    """Atualizar descrição de cargo"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    cargo['updated_at'] = datetime.now(timezone.utc)
    await db.cargos.update_one({"id": cargo_id}, {"$set": cargo})
    return {"success": True}

# ===== FUNCIONÁRIOS =====
@api_router.get("/funcionarios")
async def listar_funcionarios(situacao: Optional[str] = None, cargo_id: Optional[str] = None, user: User = Depends(require_auth)):
    """Listar funcionários"""
    filtro = {}
    if situacao:
        filtro["situacao"] = situacao
    if cargo_id:
        filtro["dados_contratuais.cargo_id"] = cargo_id
    
    funcionarios = await db.funcionarios_rh.find(filtro, {"_id": 0}).to_list(1000)
    return funcionarios

@api_router.post("/funcionarios")
async def criar_funcionario(funcionario: FuncionarioRH, user: User = Depends(require_auth)):
    """Cadastrar novo funcionário"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Verificar se CPF já existe
    existente = await db.funcionarios_rh.find_one({"cpf": funcionario.cpf}, {"_id": 0})
    if existente:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")
    
    funcionario_dict = funcionario.model_dump()
    await db.funcionarios_rh.insert_one(funcionario_dict)
    
    funcionario_criado = await db.funcionarios_rh.find_one({"id": funcionario.id}, {"_id": 0})
    return {"success": True, "funcionario": funcionario_criado}

@api_router.get("/funcionarios/{funcionario_id}")
async def obter_funcionario(funcionario_id: str, user: User = Depends(require_auth)):
    """Obter detalhes completos de um funcionário"""
    funcionario = await db.funcionarios_rh.find_one({"id": funcionario_id}, {"_id": 0})
    if not funcionario:
        raise HTTPException(status_code=404, detail="Funcionário não encontrado")
    
    # Buscar ficha individual se existir
    if funcionario.get('ficha_individual_id'):
        ficha = await db.fichas_individuais.find_one({"id": funcionario['ficha_individual_id']}, {"_id": 0})
        funcionario['ficha_individual'] = ficha
    
    return funcionario

@api_router.put("/funcionarios/{funcionario_id}")
async def atualizar_funcionario(funcionario_id: str, funcionario: dict, user: User = Depends(require_auth)):
    """Atualizar dados do funcionário"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    funcionario['updated_at'] = datetime.now(timezone.utc)
    await db.funcionarios_rh.update_one({"id": funcionario_id}, {"$set": funcionario})
    return {"success": True}

# ===== FICHA INDIVIDUAL (FO06) =====
@api_router.post("/fichas-individuais")
async def criar_ficha_individual(ficha: FichaIndividual, user: User = Depends(require_auth)):
    """Criar ficha individual do funcionário (FO06)"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    ficha_dict = ficha.model_dump()
    await db.fichas_individuais.insert_one(ficha_dict)
    
    # Vincular ficha ao funcionário
    await db.funcionarios_rh.update_one(
        {"id": ficha.funcionario_id},
        {"$set": {"ficha_individual_id": ficha.id}}
    )
    
    ficha_criada = await db.fichas_individuais.find_one({"id": ficha.id}, {"_id": 0})
    return {"success": True, "ficha": ficha_criada}

@api_router.get("/fichas-individuais/{ficha_id}")
async def obter_ficha_individual(ficha_id: str, user: User = Depends(require_auth)):
    """Obter ficha individual completa"""
    ficha = await db.fichas_individuais.find_one({"id": ficha_id}, {"_id": 0})
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha não encontrada")
    return ficha

@api_router.get("/fichas-individuais/funcionario/{funcionario_id}")
async def obter_ficha_por_funcionario(funcionario_id: str, user: User = Depends(require_auth)):
    """Obter ficha individual pelo ID do funcionário"""
    ficha = await db.fichas_individuais.find_one({"funcionario_id": funcionario_id}, {"_id": 0})
    if not ficha:
        raise HTTPException(status_code=404, detail="Ficha não encontrada")
    return ficha

@api_router.put("/fichas-individuais/{ficha_id}")
async def atualizar_ficha_individual(ficha_id: str, ficha: dict, user: User = Depends(require_auth)):
    """Atualizar ficha individual"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    ficha['updated_at'] = datetime.now(timezone.utc)
    await db.fichas_individuais.update_one({"id": ficha_id}, {"$set": ficha})
    return {"success": True}

@api_router.post("/fichas-individuais/{ficha_id}/historico")
async def adicionar_historico(ficha_id: str, registro: RegistroHistorico, user: User = Depends(require_auth)):
    """Adicionar registro ao histórico da ficha"""
    if user.role not in ['admin', 'rh', 'diretoria']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    registro_dict = registro.model_dump()
    await db.fichas_individuais.update_one(
        {"id": ficha_id},
        {"$push": {"historico_registros": registro_dict}, "$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    return {"success": True, "registro": registro_dict}

# ===== MÓDULOS DE TREINAMENTO =====
@api_router.get("/modulos-treinamento")
async def listar_modulos_treinamento(ativo: Optional[bool] = None, user: User = Depends(require_auth)):
    """Listar módulos de treinamento disponíveis"""
    filtro = {}
    if ativo is not None:
        filtro["ativo"] = ativo
    
    modulos = await db.modulos_treinamento.find(filtro, {"_id": 0}).to_list(1000)
    return modulos

@api_router.post("/modulos-treinamento")
async def criar_modulo_treinamento(modulo: ModuloTreinamento, user: User = Depends(require_auth)):
    """Criar novo módulo de treinamento"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    modulo_dict = modulo.model_dump()
    await db.modulos_treinamento.insert_one(modulo_dict)
    
    modulo_criado = await db.modulos_treinamento.find_one({"id": modulo.id}, {"_id": 0})
    return {"success": True, "modulo": modulo_criado}

@api_router.put("/modulos-treinamento/{modulo_id}")
async def atualizar_modulo_treinamento(modulo_id: str, modulo: dict, user: User = Depends(require_auth)):
    """Atualizar módulo de treinamento"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.modulos_treinamento.update_one({"id": modulo_id}, {"$set": modulo})
    return {"success": True}

# ===== TREINAMENTOS DE FUNCIONÁRIOS (FO08) =====
@api_router.get("/treinamentos-funcionarios")
async def listar_treinamentos_funcionarios(
    funcionario_id: Optional[str] = None,
    status: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar treinamentos de funcionários"""
    filtro = {}
    if funcionario_id:
        filtro["funcionario_id"] = funcionario_id
    if status:
        filtro["status"] = status
    
    treinamentos = await db.treinamentos_funcionarios.find(filtro, {"_id": 0}).sort("data_programada", -1).to_list(1000)
    return treinamentos

@api_router.post("/treinamentos-funcionarios")
async def programar_treinamento(treinamento: TreinamentoFuncionario, user: User = Depends(require_auth)):
    """Programar treinamento para funcionário"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    treinamento_dict = treinamento.model_dump()
    await db.treinamentos_funcionarios.insert_one(treinamento_dict)
    
    treinamento_criado = await db.treinamentos_funcionarios.find_one({"id": treinamento.id}, {"_id": 0})
    return {"success": True, "treinamento": treinamento_criado}

@api_router.put("/treinamentos-funcionarios/{treinamento_id}/realizar")
async def registrar_realizacao_treinamento(treinamento_id: str, dados: dict, user: User = Depends(require_auth)):
    """Registrar realização de treinamento"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {
        "status": "realizado",
        "data_realizada": dados.get("data_realizada"),
        "instrutor": dados.get("instrutor"),
        "carga_horaria_realizada": dados.get("carga_horaria_realizada"),
        "local": dados.get("local"),
        "tipo_realizacao": dados.get("tipo_realizacao"),
        "certificado_url": dados.get("certificado_url"),
        "certificado_numero": dados.get("certificado_numero"),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.treinamentos_funcionarios.update_one({"id": treinamento_id}, {"$set": update_data})
    return {"success": True}

@api_router.put("/treinamentos-funcionarios/{treinamento_id}/reprogramar")
async def reprogramar_treinamento(treinamento_id: str, dados: dict, user: User = Depends(require_auth)):
    """Reprogramar treinamento"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {
        "status": "reprogramado",
        "data_reprogramada": dados.get("data_reprogramada"),
        "motivo_reprogramacao": dados.get("motivo_reprogramacao"),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.treinamentos_funcionarios.update_one({"id": treinamento_id}, {"$set": update_data})
    return {"success": True}

# ===== AVALIAÇÃO DE EFICÁCIA =====
@api_router.post("/avaliacoes-eficacia")
async def avaliar_eficacia_treinamento(avaliacao: AvaliacaoEficaciaTreinamento, user: User = Depends(require_auth)):
    """Avaliar eficácia de treinamento realizado"""
    if user.role not in ['admin', 'rh', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    avaliacao_dict = avaliacao.model_dump()
    await db.avaliacoes_eficacia.insert_one(avaliacao_dict)
    
    # Se não foi eficaz e requer novo treinamento, criar registro
    if avaliacao.requer_novo_treinamento:
        treinamento_original = await db.treinamentos_funcionarios.find_one({"id": avaliacao.treinamento_id}, {"_id": 0})
        if treinamento_original:
            novo_treinamento = TreinamentoFuncionario(
                funcionario_id=treinamento_original['funcionario_id'],
                funcionario_nome=treinamento_original['funcionario_nome'],
                modulo_treinamento_id=treinamento_original['modulo_treinamento_id'],
                modulo_treinamento_nome=treinamento_original['modulo_treinamento_nome'],
                status="programado",
                data_programada=(datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
            )
            novo_treinamento_dict = novo_treinamento.model_dump()
            await db.treinamentos_funcionarios.insert_one(novo_treinamento_dict)
            
            # Atualizar avaliação com ID do novo treinamento
            await db.avaliacoes_eficacia.update_one(
                {"id": avaliacao.id},
                {"$set": {"treinamento_reprogramado_id": novo_treinamento.id}}
            )
    
    avaliacao_criada = await db.avaliacoes_eficacia.find_one({"id": avaliacao.id}, {"_id": 0})
    return {"success": True, "avaliacao": avaliacao_criada}

@api_router.get("/avaliacoes-eficacia/funcionario/{funcionario_id}")
async def listar_avaliacoes_funcionario(funcionario_id: str, user: User = Depends(require_auth)):
    """Listar avaliações de eficácia de um funcionário"""
    avaliacoes = await db.avaliacoes_eficacia.find({"funcionario_id": funcionario_id}, {"_id": 0}).sort("data_avaliacao", -1).to_list(1000)
    return avaliacoes

# ===== CRONOGRAMA ANUAL (FO07) =====
@api_router.get("/cronograma-treinamento")
async def obter_cronograma_anual(ano: int, user: User = Depends(require_auth)):
    """Obter cronograma anual de treinamentos"""
    cronograma = await db.cronograma_treinamento.find({"ano": ano}, {"_id": 0}).sort("mes_previsto", 1).to_list(1000)
    return cronograma

@api_router.post("/cronograma-treinamento")
async def adicionar_ao_cronograma(item: CronogramaAnualTreinamento, user: User = Depends(require_auth)):
    """Adicionar item ao cronograma anual"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    item_dict = item.model_dump()
    await db.cronograma_treinamento.insert_one(item_dict)
    
    item_criado = await db.cronograma_treinamento.find_one({"id": item.id}, {"_id": 0})
    return {"success": True, "item": item_criado}

# ===== NÍVEIS DE QUALIFICAÇÃO (FO27) =====
@api_router.get("/niveis-qualificacao")
async def listar_niveis_qualificacao(cargo_id: Optional[str] = None, user: User = Depends(require_auth)):
    """Listar níveis de qualificação"""
    filtro = {}
    if cargo_id:
        filtro["cargo_id"] = cargo_id
    
    niveis = await db.niveis_qualificacao.find(filtro, {"_id": 0}).sort("nivel", 1).to_list(1000)
    return niveis

@api_router.post("/niveis-qualificacao")
async def criar_nivel_qualificacao(nivel: NivelQualificacao, user: User = Depends(require_auth)):
    """Criar nível de qualificação"""
    if user.role not in ['admin', 'rh']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    nivel_dict = nivel.model_dump()
    await db.niveis_qualificacao.insert_one(nivel_dict)
    
    nivel_criado = await db.niveis_qualificacao.find_one({"id": nivel.id}, {"_id": 0})
    return {"success": True, "nivel": nivel_criado}

@api_router.post("/qualificacoes-funcionarios")
async def atribuir_qualificacao(qualificacao: QualificacaoFuncionario, user: User = Depends(require_auth)):
    """Atribuir nível de qualificação a funcionário"""
    if user.role not in ['admin', 'rh', 'diretoria']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    qualificacao_dict = qualificacao.model_dump()
    await db.qualificacoes_funcionarios.insert_one(qualificacao_dict)
    
    qualificacao_criada = await db.qualificacoes_funcionarios.find_one({"id": qualificacao.id}, {"_id": 0})
    return {"success": True, "qualificacao": qualificacao_criada}

# ===== AVALIAÇÕES ANUAIS =====
@api_router.post("/avaliacoes-anuais")
async def criar_avaliacao_anual(avaliacao: AvaliacaoAnual, user: User = Depends(require_auth)):
    """Criar avaliação anual do funcionário"""
    if user.role not in ['admin', 'rh', 'diretoria', 'supervisor']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    avaliacao_dict = avaliacao.model_dump()
    await db.avaliacoes_anuais.insert_one(avaliacao_dict)
    
    # Atualizar ficha individual com data da última avaliação
    ficha = await db.fichas_individuais.find_one({"funcionario_id": avaliacao.funcionario_id}, {"_id": 0})
    if ficha:
        proxima_avaliacao = (datetime.strptime(avaliacao.data_avaliacao, "%Y-%m-%d") + timedelta(days=365)).strftime("%Y-%m-%d")
        await db.fichas_individuais.update_one(
            {"id": ficha['id']},
            {"$set": {
                "ultima_avaliacao": avaliacao.data_avaliacao,
                "proxima_avaliacao": proxima_avaliacao,
                "updated_at": datetime.now(timezone.utc)
            }}
        )
    
    avaliacao_criada = await db.avaliacoes_anuais.find_one({"id": avaliacao.id}, {"_id": 0})
    return {"success": True, "avaliacao": avaliacao_criada}

@api_router.get("/avaliacoes-anuais/funcionario/{funcionario_id}")
async def listar_avaliacoes_anuais(funcionario_id: str, user: User = Depends(require_auth)):
    """Listar avaliações anuais de um funcionário"""
    avaliacoes = await db.avaliacoes_anuais.find({"funcionario_id": funcionario_id}, {"_id": 0}).sort("ano", -1).to_list(1000)
    return avaliacoes

# ===== DASHBOARD RH =====
@api_router.get("/dashboard-rh")
async def dashboard_rh(user: User = Depends(require_auth)):
    """Dashboard com indicadores de RH"""
    if user.role not in ['admin', 'rh', 'diretoria']:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    # Funcionários por situação
    total_funcionarios = await db.funcionarios_rh.count_documents({})
    ativos = await db.funcionarios_rh.count_documents({"situacao": "ativo"})
    experiencia = await db.funcionarios_rh.count_documents({"situacao": "experiencia"})
    
    # Treinamentos pendentes
    treinamentos_programados = await db.treinamentos_funcionarios.count_documents({"status": "programado"})
    treinamentos_atrasados = await db.treinamentos_funcionarios.count_documents({
        "status": "programado",
        "data_programada": {"$lt": datetime.now().strftime("%Y-%m-%d")}
    })
    
    # Avaliações próximas (próximos 30 dias)
    data_limite = (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
    avaliacoes_proximas = await db.fichas_individuais.count_documents({
        "proxima_avaliacao": {"$lte": data_limite, "$gte": datetime.now().strftime("%Y-%m-%d")}
    })
    
    # Funcionários por cargo
    pipeline = [
        {"$group": {"_id": "$dados_contratuais.cargo_nome", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    funcionarios_por_cargo = await db.funcionarios_rh.aggregate(pipeline).to_list(10)
    
    return {
        "resumo": {
            "total_funcionarios": total_funcionarios,
            "ativos": ativos,
            "em_experiencia": experiencia
        },
        "treinamentos": {
            "programados": treinamentos_programados,
            "atrasados": treinamentos_atrasados
        },
        "avaliacoes_proximas": avaliacoes_proximas,
        "distribuicao_cargos": funcionarios_por_cargo
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
