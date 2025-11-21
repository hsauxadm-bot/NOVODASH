import { useEffect, useState } from 'react';
import Papa from 'papaparse';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Building2, CheckCircle, Clock, AlertTriangle, FileText, XCircle,
  Search, Moon, Sun, Phone, Mail, MapPin, MessageCircle, DollarSign,
  Calendar, TrendingUp, Filter
} from 'lucide-react';
import { toast } from 'sonner';

const ETAPAS_OBRA = [
  'OS RECEBIDA', 'DATA LIMITE', 'CONTATO', 'VISITA', 'RGCO',
  'CROQUI', 'CONSTRUIR ABRIGO', 'LIBERAR B190', 'ENTREGAR B190',
  'AGENDAR MONTAGEM', 'EXECUÇÃO', 'ENVIAR PASTA', 'FATURAR'
];

const STATUS_CONFIG = {
  concluido: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Concluída' },
  andamento: { color: 'bg-blue-100 text-blue-800', icon: Clock, label: 'Em Andamento' },
  atrasado: { color: 'bg-red-100 text-red-800', icon: AlertTriangle, label: 'Atrasada' },
  negociacao: { color: 'bg-purple-100 text-purple-800', icon: FileText, label: 'Em Negociação' },
  cancelado: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Cancelada' }
};

const DashboardObras = ({ user }) => {
  const [darkMode, setDarkMode] = useState(false);
  const [obras, setObras] = useState([]);
  const [obrasFiltradas, setObrasFiltradas] = useState([]);
  const [despesas, setDespesas] = useState([]);
  const [notasFiscais, setNotasFiscais] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('todos');
  const [cidadeFiltro, setCidadeFiltro] = useState('todas');
  const [limitePorPagina, setLimitePorPagina] = useState(20);
  
  // Modals
  const [obraSelecionada, setObraSelecionada] = useState(null);
  const [showDetalhes, setShowDetalhes] = useState(false);
  const [showNotasFiscais, setShowNotasFiscais] = useState(false);
  const [showResumoMensal, setShowResumoMensal] = useState(false);
  const [mesSelecionado, setMesSelecionado] = useState('TOTAL');

  // Verificar permissões do usuário
  const canViewFinancial = ['admin', 'financeiro'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    carregarDadosMockados();
  }, []);

  useEffect(() => {
    filtrarObras();
  }, [obras, busca, statusFiltro, cidadeFiltro]);

  const carregarDadosMockados = () => {
    // Dados mockados para demonstração
    const obrasMock = [
      {
        id: '001',
        numero_os: 'OS-2025-001',
        razao_social: 'Construtora ABC Ltda',
        nome_fantasia: 'ABC Construções',
        cnpj: '12.345.678/0001-90',
        projeto: 'Instalação Central GLP',
        bic: 'BIC-001',
        cidade: 'São Paulo',
        endereco: 'Rua das Flores, 123',
        contato: 'João Silva',
        telefone: '(11) 98765-4321',
        email: 'joao@abc.com',
        data_recebimento: '2025-01-15',
        data_limite: '2025-02-15',
        valor_orcado: 45000,
        valor_faturado: 45000,
        etapas: [
          { nome: 'OS RECEBIDA', concluida: true, data: '2025-01-15' },
          { nome: 'DATA LIMITE', concluida: true, data: '2025-01-16' },
          { nome: 'CONTATO', concluida: true, data: '2025-01-17' },
          { nome: 'VISITA', concluida: true, data: '2025-01-20' },
          { nome: 'RGCO', concluida: true, data: '2025-01-22' },
          { nome: 'CROQUI', concluida: true, data: '2025-01-25' },
          { nome: 'CONSTRUIR ABRIGO', concluida: true, data: '2025-01-28' },
          { nome: 'LIBERAR B190', concluida: true, data: '2025-02-01' },
          { nome: 'ENTREGAR B190', concluida: true, data: '2025-02-05' },
          { nome: 'AGENDAR MONTAGEM', concluida: true, data: '2025-02-08' },
          { nome: 'EXECUÇÃO', concluida: true, data: '2025-02-12' },
          { nome: 'ENVIAR PASTA', concluida: true, data: '2025-02-13' },
          { nome: 'FATURAR', concluida: true, data: '2025-02-14' }
        ],
        notas: 'Obra concluída sem intercorrências'
      },
      {
        id: '002',
        numero_os: 'OS-2025-002',
        razao_social: 'Indústria XYZ S.A.',
        nome_fantasia: 'XYZ Industrial',
        cnpj: '98.765.432/0001-10',
        projeto: 'Retrofit Central GLP',
        bic: 'BIC-002',
        cidade: 'Guarulhos',
        endereco: 'Av. Industrial, 500',
        contato: 'Maria Santos',
        telefone: '(11) 91234-5678',
        email: 'maria@xyz.com',
        data_recebimento: '2025-02-01',
        data_limite: '2025-03-15',
        valor_orcado: 78000,
        valor_faturado: 0,
        etapas: [
          { nome: 'OS RECEBIDA', concluida: true, data: '2025-02-01' },
          { nome: 'DATA LIMITE', concluida: true, data: '2025-02-01' },
          { nome: 'CONTATO', concluida: true, data: '2025-02-02' },
          { nome: 'VISITA', concluida: true, data: '2025-02-05' },
          { nome: 'RGCO', concluida: true, data: '2025-02-08' },
          { nome: 'CROQUI', concluida: true, data: '2025-02-12' },
          { nome: 'CONSTRUIR ABRIGO', concluida: false, data: null },
          { nome: 'LIBERAR B190', concluida: false, data: null },
          { nome: 'ENTREGAR B190', concluida: false, data: null },
          { nome: 'AGENDAR MONTAGEM', concluida: false, data: null },
          { nome: 'EXECUÇÃO', concluida: false, data: null },
          { nome: 'ENVIAR PASTA', concluida: false, data: null },
          { nome: 'FATURAR', concluida: false, data: null }
        ],
        notas: 'Aguardando aprovação do cliente para construção do abrigo'
      },
      {
        id: '003',
        numero_os: 'OS-2025-003',
        razao_social: 'Hospital Beta',
        nome_fantasia: 'Hospital Beta',
        cnpj: '11.222.333/0001-44',
        projeto: 'Nova Central Hospitalar',
        bic: 'BIC-003',
        cidade: 'São Paulo',
        endereco: 'Rua da Saúde, 789',
        contato: 'Dr. Carlos',
        telefone: '(11) 94567-8901',
        email: 'carlos@hospitalbeta.com',
        data_recebimento: '2024-12-15',
        data_limite: '2025-01-30',
        valor_orcado: 120000,
        valor_faturado: 0,
        etapas: [
          { nome: 'OS RECEBIDA', concluida: true, data: '2024-12-15' },
          { nome: 'DATA LIMITE', concluida: true, data: '2024-12-15' },
          { nome: 'CONTATO', concluida: true, data: '2024-12-16' },
          { nome: 'VISITA', concluida: true, data: '2024-12-18' },
          { nome: 'RGCO', concluida: false, data: null },
          { nome: 'CROQUI', concluida: false, data: null },
          { nome: 'CONSTRUIR ABRIGO', concluida: false, data: null },
          { nome: 'LIBERAR B190', concluida: false, data: null },
          { nome: 'ENTREGAR B190', concluida: false, data: null },
          { nome: 'AGENDAR MONTAGEM', concluida: false, data: null },
          { nome: 'EXECUÇÃO', concluida: false, data: null },
          { nome: 'ENVIAR PASTA', concluida: false, data: null },
          { nome: 'FATURAR', concluida: false, data: null }
        ],
        notas: 'OBRA ATRASADA - Cliente não liberou área'
      }
    ];

    setObras(obrasMock);
    setObrasFiltradas(obrasMock);
    setLoading(false);
  };

  const calcularStatusObra = (obra) => {
    const etapasConcluidas = obra.etapas.filter(e => e.concluida).length;
    const totalEtapas = obra.etapas.length;
    const percentualConcluido = (etapasConcluidas / totalEtapas) * 100;

    const hoje = new Date();
    const dataLimite = new Date(obra.data_limite);
    const atrasada = hoje > dataLimite && percentualConcluido < 100;

    if (percentualConcluido === 100) return 'concluido';
    if (atrasada) return 'atrasado';
    if (percentualConcluido > 0) return 'andamento';
    return 'negociacao';
  };

  const calcularProgresso = (obra) => {
    const etapasConcluidas = obra.etapas.filter(e => e.concluida).length;
    return (etapasConcluidas / obra.etapas.length) * 100;
  };

  const calcularDiasAguardando = (obra) => {
    const ultimaEtapaConcluida = obra.etapas.filter(e => e.concluida).pop();
    if (!ultimaEtapaConcluida || !ultimaEtapaConcluida.data) return 0;
    
    const hoje = new Date();
    const dataUltimaEtapa = new Date(ultimaEtapaConcluida.data);
    const diffTime = Math.abs(hoje - dataUltimaEtapa);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const filtrarObras = () => {
    let resultado = [...obras];

    // Busca
    if (busca) {
      resultado = resultado.filter(obra =>
        obra.numero_os.toLowerCase().includes(busca.toLowerCase()) ||
        obra.razao_social.toLowerCase().includes(busca.toLowerCase()) ||
        obra.cidade.toLowerCase().includes(busca.toLowerCase()) ||
        obra.projeto.toLowerCase().includes(busca.toLowerCase())
      );
    }

    // Filtro de status
    if (statusFiltro !== 'todos') {
      resultado = resultado.filter(obra => calcularStatusObra(obra) === statusFiltro);
    }

    // Filtro de cidade
    if (cidadeFiltro !== 'todas') {
      resultado = resultado.filter(obra => obra.cidade === cidadeFiltro);
    }

    setObrasFiltradas(resultado.slice(0, limitePorPagina));
  };

  const obterKPIs = () => {
    const total = obras.length;
    const concluidas = obras.filter(o => calcularStatusObra(o) === 'concluido').length;
    const andamento = obras.filter(o => calcularStatusObra(o) === 'andamento').length;
    const atrasadas = obras.filter(o => calcularStatusObra(o) === 'atrasado').length;
    const negociacao = obras.filter(o => calcularStatusObra(o) === 'negociacao').length;
    const canceladas = obras.filter(o => calcularStatusObra(o) === 'cancelado').length;

    return { total, concluidas, andamento, atrasadas, negociacao, canceladas };
  };

  const formatarMoeda = (valor) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor);
  };

  const abrirWhatsApp = (telefone, obra) => {
    const numero = telefone.replace(/\D/g, '');
    const mensagem = `Olá! Sobre a OS ${obra.numero_os} - ${obra.projeto}`;
    window.open(`https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`, '_blank');
  };

  const abrirMaps = (endereco, cidade) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${endereco}, ${cidade}`)}`, '_blank');
  };

  const kpis = obterKPIs();
  const cidades = [...new Set(obras.map(o => o.cidade))];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-slate-900' : 'bg-slate-50'}`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`} data-testid="dashboard-obras-title">
              Dashboard de Obras
            </h1>
            <p className={darkMode ? 'text-slate-400' : 'text-slate-600'}>Gestão completa de obras e projetos</p>
          </div>
          
          <Button
            variant="outline"
            size="icon"
            onClick={() => setDarkMode(!darkMode)}
            data-testid="toggle-dark-mode"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { key: 'total', label: 'Total', value: kpis.total, icon: Building2, color: 'text-blue-600' },
            { key: 'concluidas', label: 'Concluídas', value: kpis.concluidas, icon: CheckCircle, color: 'text-green-600' },
            { key: 'andamento', label: 'Em Andamento', value: kpis.andamento, icon: Clock, color: 'text-blue-600' },
            { key: 'atrasadas', label: 'Atrasadas', value: kpis.atrasadas, icon: AlertTriangle, color: 'text-red-600' },
            { key: 'negociacao', label: 'Negociação', value: kpis.negociacao, icon: FileText, color: 'text-purple-600' },
            { key: 'canceladas', label: 'Canceladas', value: kpis.canceladas, icon: XCircle, color: 'text-gray-600' }
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card
                key={kpi.key}
                className={`cursor-pointer transition-all hover:shadow-lg ${darkMode ? 'bg-slate-800 border-slate-700' : ''}`}
                onClick={() => setStatusFiltro(kpi.key === 'total' ? 'todos' : kpi.key.replace('s', ''))}
                data-testid={`kpi-${kpi.key}`}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <Icon className={`h-8 w-8 ${kpi.color}`} />
                    <span className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                      {kpi.value}
                    </span>
                  </div>
                  <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>{kpi.label}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Filtros */}
        <Card className={darkMode ? 'bg-slate-800 border-slate-700' : ''}>
          <CardHeader>
            <CardTitle className={darkMode ? 'text-white' : ''}>Filtros e Busca</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
                <Input
                  placeholder="Buscar por OS, cliente, cidade..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="pl-10"
                  data-testid="search-obras"
                />
              </div>

              <Select value={statusFiltro} onValueChange={setStatusFiltro}>
                <SelectTrigger data-testid="filter-status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Status</SelectItem>
                  <SelectItem value="concluido">Concluídas</SelectItem>
                  <SelectItem value="andamento">Em Andamento</SelectItem>
                  <SelectItem value="atrasado">Atrasadas</SelectItem>
                  <SelectItem value="negociacao">Em Negociação</SelectItem>
                  <SelectItem value="cancelado">Canceladas</SelectItem>
                </SelectContent>
              </Select>

              <Select value={cidadeFiltro} onValueChange={setCidadeFiltro}>
                <SelectTrigger data-testid="filter-cidade">
                  <SelectValue placeholder="Cidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as Cidades</SelectItem>
                  {cidades.map(cidade => (
                    <SelectItem key={cidade} value={cidade}>{cidade}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={String(limitePorPagina)} onValueChange={(v) => setLimitePorPagina(Number(v))}>
                <SelectTrigger>
                  <SelectValue placeholder="Registros" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="20">20 registros</SelectItem>
                  <SelectItem value="30">30 registros</SelectItem>
                  <SelectItem value="50">50 registros</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Obras */}
        <Card className={darkMode ? 'bg-slate-800 border-slate-700' : ''}>
          <CardHeader>
            <CardTitle className={darkMode ? 'text-white' : ''}>Obras ({obrasFiltradas.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {obrasFiltradas.map((obra) => {
                const status = calcularStatusObra(obra);
                const config = STATUS_CONFIG[status];
                const progresso = calcularProgresso(obra);
                const diasAguardando = calcularDiasAguardando(obra);

                return (
                  <div
                    key={obra.id}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-lg ${
                      darkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-200'
                    }`}
                    onClick={() => {
                      setObraSelecionada(obra);
                      setShowDetalhes(true);
                    }}
                    data-testid={`obra-card-${obra.id}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                            {obra.numero_os}
                          </h3>
                          <Badge className={config.color}>
                            {config.label}
                          </Badge>
                          {diasAguardando > 0 && (
                            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
                              Aguardando há {diasAguardando} dias
                            </Badge>
                          )}
                        </div>
                        <p className={`text-sm ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <strong>{obra.razao_social}</strong> - {obra.projeto}
                        </p>
                        <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {obra.cidade} | Limite: {new Date(obra.data_limite).toLocaleDateString('pt-BR')}
                        </p>
                      </div>

                      {canViewFinancial && (
                        <div className="text-right">
                          <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>Orçado</p>
                          <p className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                            {formatarMoeda(obra.valor_orcado)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className={darkMode ? 'text-slate-400' : 'text-slate-600'}>
                          Progresso: {progresso.toFixed(0)}%
                        </span>
                        <span className={darkMode ? 'text-slate-400' : 'text-slate-600'}>
                          {obra.etapas.filter(e => e.concluida).length} de {obra.etapas.length} etapas
                        </span>
                      </div>
                      <Progress 
                        value={progresso} 
                        className={`h-3 ${status === 'atrasado' ? 'bg-red-100' : ''}`}
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center space-x-2 mt-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirWhatsApp(obra.telefone, obra);
                        }}
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        WhatsApp
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirMaps(obra.endereco, obra.cidade);
                        }}
                      >
                        <MapPin className="h-4 w-4 mr-1" />
                        Mapa
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.location.href = `tel:${obra.telefone}`;
                        }}
                      >
                        <Phone className="h-4 w-4 mr-1" />
                        Ligar
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Modal de Detalhes da Obra */}
        <Dialog open={showDetalhes} onOpenChange={setShowDetalhes}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalhes da Obra - {obraSelecionada?.numero_os}</DialogTitle>
            </DialogHeader>
            {obraSelecionada && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Informações Gerais */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Informações Gerais</h3>
                  <div className="space-y-2 text-sm">
                    <p><strong>Razão Social:</strong> {obraSelecionada.razao_social}</p>
                    <p><strong>Nome Fantasia:</strong> {obraSelecionada.nome_fantasia}</p>
                    <p><strong>CNPJ:</strong> {obraSelecionada.cnpj}</p>
                    <p><strong>Projeto:</strong> {obraSelecionada.projeto}</p>
                    <p><strong>BIC:</strong> {obraSelecionada.bic}</p>
                    <p><strong>Contato:</strong> {obraSelecionada.contato}</p>
                    <p><strong>Telefone:</strong> {obraSelecionada.telefone}</p>
                    <p><strong>Email:</strong> {obraSelecionada.email}</p>
                    <p><strong>Endereço:</strong> {obraSelecionada.endereco}, {obraSelecionada.cidade}</p>
                    <p><strong>Data Recebimento:</strong> {new Date(obraSelecionada.data_recebimento).toLocaleDateString('pt-BR')}</p>
                    <p><strong>Data Limite:</strong> {new Date(obraSelecionada.data_limite).toLocaleDateString('pt-BR')}</p>
                    {canViewFinancial && (
                      <>
                        <p><strong>Valor Orçado:</strong> {formatarMoeda(obraSelecionada.valor_orcado)}</p>
                        <p><strong>Valor Faturado:</strong> {formatarMoeda(obraSelecionada.valor_faturado)}</p>
                      </>
                    )}
                    {obraSelecionada.notas && (
                      <div className="mt-4">
                        <p className="font-semibold">Notas:</p>
                        <p className="text-slate-600">{obraSelecionada.notas}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Timeline de Etapas */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Timeline das Etapas</h3>
                  <div className="space-y-3">
                    {obraSelecionada.etapas.map((etapa, index) => (
                      <div key={index} className="flex items-start space-x-3">
                        <div className={`w-3 h-3 mt-1 rounded-full flex-shrink-0 ${
                          etapa.concluida ? 'bg-green-500' : 'bg-gray-300'
                        }`} />
                        <div className="flex-1">
                          <p className={`text-sm font-medium ${
                            etapa.concluida ? 'text-slate-900' : 'text-slate-400'
                          }`}>
                            {etapa.nome}
                          </p>
                          {etapa.data && (
                            <p className="text-xs text-slate-500">
                              {new Date(etapa.data).toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </div>
                        {etapa.concluida && (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {canViewFinancial && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              variant="outline"
              onClick={() => setShowNotasFiscais(true)}
              data-testid="btn-notas-fiscais"
            >
              <FileText className="mr-2 h-5 w-5" />
              Notas Fiscais
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowResumoMensal(true)}
              data-testid="btn-resumo-mensal"
            >
              <Calendar className="mr-2 h-5 w-5" />
              Resumo Mensal
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardObras;
