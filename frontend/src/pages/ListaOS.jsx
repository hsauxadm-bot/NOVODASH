import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, FileText, Clock, CheckCircle, AlertCircle, Filter, PlayCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const STATUS_CONFIG = {
  'Pendente': { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  'Em Atendimento': { color: 'bg-blue-100 text-blue-800', icon: AlertCircle },
  'Finalizada': { color: 'bg-green-100 text-green-800', icon: CheckCircle },
  'Cancelada': { color: 'bg-gray-100 text-gray-800', icon: AlertCircle }
};

function ListaOS({ user }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [osList, setOsList] = useState([]);
  const [filteredOS, setFilteredOS] = useState([]);
  const [equipes, setEquipes] = useState([]);
  const [filtroEquipe, setFiltroEquipe] = useState('todas');
  const [tabAtiva, setTabAtiva] = useState('todas');
  const [estatisticas, setEstatisticas] = useState(null);

  useEffect(() => {
    carregarOS();
    carregarEquipes();
    carregarEstatisticas();
  }, []);

  useEffect(() => {
    aplicarFiltros();
  }, [osList, tabAtiva, filtroEquipe]);

  const carregarOS = async () => {
    try {
      const response = await axios.get(`${API}/os`);
      setOsList(response.data);
    } catch (error) {
      console.error('Erro ao carregar OS:', error);
      toast.error('Erro ao carregar ordens de serviço');
    } finally {
      setLoading(false);
    }
  };

  const carregarEquipes = async () => {
    try {
      const response = await axios.get(`${API}/equipes`);
      setEquipes(response.data.filter(eq => eq.ativa));
    } catch (error) {
      console.error('Erro ao carregar equipes:', error);
    }
  };

  const carregarEstatisticas = async () => {
    try {
      const response = await axios.get(`${API}/os/estatisticas/dashboard`);
      setEstatisticas(response.data);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const aplicarFiltros = () => {
    let resultado = [...osList];

    // Filtro por status (tab)
    if (tabAtiva !== 'todas') {
      resultado = resultado.filter(os => os.status === tabAtiva);
    }

    // Filtro por equipe
    if (filtroEquipe !== 'todas') {
      resultado = resultado.filter(os => os.equipe_id === filtroEquipe);
    }

    setFilteredOS(resultado);
  };

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG['Pendente'];
    const Icon = config.icon;

    return (
      <Badge className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {status}
      </Badge>
    );
  };

  const formatarData = (dataISO) => {
    const data = new Date(dataISO);
    return data.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isPrazoProximo = (prazoISO) => {
    const prazo = new Date(prazoISO);
    const agora = new Date();
    const diff = prazo - agora;
    const horas = diff / (1000 * 60 * 60);
    return horas > 0 && horas < 24; // Menos de 24 horas
  };

  const isPrazoVencido = (prazoISO) => {
    return new Date(prazoISO) < new Date();
  };

  const contarPorStatus = (status) => {
    return osList.filter(os => os.status === status).length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Ordens de Serviço</h1>
          <p className="text-slate-600 mt-1">Gerenciar todas as OS do sistema</p>
        </div>
        <Button onClick={() => navigate('/os/nova')}>
          <Plus className="w-4 h-4 mr-2" />
          Nova OS
        </Button>
      </div>

      {/* Dashboard de Estatísticas */}
      {estatisticas && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Pendentes */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <Clock className="w-4 h-4 text-yellow-600" />
                Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">
                {estatisticas.total_pendentes}
              </div>
            </CardContent>
          </Card>

          {/* Em Atendimento */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <PlayCircle className="w-4 h-4 text-blue-600" />
                Em Atendimento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {estatisticas.total_em_atendimento}
              </div>
            </CardContent>
          </Card>

          {/* Finalizadas */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Finalizadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {estatisticas.total_finalizadas}
              </div>
            </CardContent>
          </Card>

          {/* Atrasadas */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                Atrasadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {estatisticas.total_atrasadas}
              </div>
            </CardContent>
          </Card>

          {/* NI Concluídas */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                NI Concluídas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">
                {estatisticas.total_ni_concluidas}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-slate-600" />
            <div className="flex-1">
              <Select value={filtroEquipe} onValueChange={setFiltroEquipe}>
                <SelectTrigger className="w-[250px]">
                  <SelectValue placeholder="Filtrar por equipe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as equipes</SelectItem>
                  {equipes.map(eq => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.nome || eq.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs por Status */}
      <Tabs value={tabAtiva} onValueChange={setTabAtiva}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="todas">
            Todas ({osList.length})
          </TabsTrigger>
          <TabsTrigger value="Pendente">
            Pendentes ({contarPorStatus('Pendente')})
          </TabsTrigger>
          <TabsTrigger value="Em Atendimento">
            Em Atendimento ({contarPorStatus('Em Atendimento')})
          </TabsTrigger>
          <TabsTrigger value="Finalizada">
            Finalizadas ({contarPorStatus('Finalizada')})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={tabAtiva} className="mt-6">
          {filteredOS.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 mx-auto text-slate-400 mb-4" />
                <p className="text-slate-600">Nenhuma OS encontrada</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredOS.map(os => (
                <Card
                  key={os.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => navigate(`/os/${os.id}`)}
                >
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold text-lg">{os.numero_os}</p>
                          <p className="text-sm text-slate-600">{os.tipo_servico}</p>
                        </div>
                        {getStatusBadge(os.status)}
                      </div>

                      {/* Cliente */}
                      <div>
                        <p className="text-sm font-semibold text-slate-700">Cliente</p>
                        <p className="text-sm text-slate-600">{os.cliente_nome}</p>
                      </div>

                      {/* Equipe */}
                      <div>
                        <p className="text-sm font-semibold text-slate-700">Equipe</p>
                        <p className="text-sm text-slate-600">{os.equipe_nome}</p>
                      </div>

                      {/* Prazo */}
                      <div>
                        <p className="text-sm font-semibold text-slate-700">Prazo</p>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-500" />
                          <p className={`text-sm ${
                            isPrazoVencido(os.prazo_final) && os.status !== 'Finalizada'
                              ? 'text-red-600 font-semibold'
                              : isPrazoProximo(os.prazo_final) && os.status !== 'Finalizada'
                              ? 'text-orange-600 font-semibold'
                              : 'text-slate-600'
                          }`}>
                            {formatarData(os.prazo_final)}
                          </p>
                        </div>
                        {isPrazoVencido(os.prazo_final) && os.status !== 'Finalizada' && (
                          <Badge className="bg-red-100 text-red-800 mt-1">
                            Atrasada
                          </Badge>
                        )}
                      </div>

                      {/* Data de criação */}
                      <div className="pt-2 border-t">
                        <p className="text-xs text-slate-500">
                          Criada em {formatarData(os.created_at)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default ListaOS;