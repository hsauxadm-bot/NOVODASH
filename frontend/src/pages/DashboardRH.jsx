import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, GraduationCap, AlertCircle, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const DashboardRH = ({ user }) => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDashboard();
  }, []);

  const carregarDashboard = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/dashboard-rh`);
      setDashboard(response.data);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      toast.error('Erro ao carregar dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  if (!dashboard) {
    return <div className="p-6">Erro ao carregar dados</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard de RH</h1>
        <p className="text-slate-600">Visão geral da gestão de recursos humanos</p>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total de Funcionários
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboard.resumo.total_funcionarios}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{dashboard.resumo.ativos}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Em Experiência</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">{dashboard.resumo.em_experiencia}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Avaliações Próximas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{dashboard.avaliacoes_proximas}</div>
            <div className="text-xs text-slate-500 mt-1">Próximos 30 dias</div>
          </CardContent>
        </Card>
      </div>

      {/* Treinamentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Treinamentos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                <div>
                  <div className="text-sm text-slate-600">Programados</div>
                  <div className="text-2xl font-bold text-blue-600">{dashboard.treinamentos.programados}</div>
                </div>
              </div>
              
              {dashboard.treinamentos.atrasados > 0 && (
                <div className="flex justify-between items-center p-3 bg-red-50 rounded">
                  <div>
                    <div className="text-sm text-slate-600">Atrasados</div>
                    <div className="text-2xl font-bold text-red-600">{dashboard.treinamentos.atrasados}</div>
                  </div>
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Distribuição por Cargo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Distribuição por Cargo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboard.distribuicao_cargos.map((item, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium">{item._id || 'Sem cargo'}</span>
                  <span className="text-lg font-bold text-blue-600">{item.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ações Rápidas */}
      <Card>
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => window.location.href = '/rh/funcionarios/novo'}
              className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all"
            >
              <Users className="h-8 w-8 mx-auto mb-2 text-slate-600" />
              <div className="text-sm font-semibold">Novo Funcionário</div>
            </button>
            
            <button
              onClick={() => window.location.href = '/rh/cargos'}
              className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all"
            >
              <div className="text-sm font-semibold">Gestão de Cargos</div>
            </button>
            
            <button
              onClick={() => window.location.href = '/rh/treinamentos'}
              className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all"
            >
              <GraduationCap className="h-8 w-8 mx-auto mb-2 text-slate-600" />
              <div className="text-sm font-semibold">Treinamentos</div>
            </button>
            
            <button
              onClick={() => window.location.href = '/rh/funcionarios'}
              className="p-4 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all"
            >
              <div className="text-sm font-semibold">Ver Funcionários</div>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardRH;
