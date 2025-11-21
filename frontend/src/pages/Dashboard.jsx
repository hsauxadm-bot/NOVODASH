import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, CheckCircle2, Clock, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user }) => {
  const [kpis, setKpis] = useState(null);
  const [osStats, setOsStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [kpisRes, statsRes] = await Promise.all([
        axios.get(`${API}/dashboard/kpis`),
        axios.get(`${API}/dashboard/os-stats`)
      ]);
      
      setKpis(kpisRes.data);
      setOsStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      if (error.response?.status !== 403) {
        toast.error('Erro ao carregar dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // If user doesn't have permission for KPIs
  if (!kpis && user.role === 'tecnico') {
    return (
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-6" data-testid="dashboard-title">Dashboard</h1>
        <Card>
          <CardContent className="pt-6">
            <p className="text-slate-600">Bem-vindo, {user.name}!</p>
            <p className="text-sm text-slate-500 mt-2">
              Use o menu lateral para acessar suas ordens de serviço e o app do técnico.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2" data-testid="dashboard-title">Dashboard</h1>
        <p className="text-slate-600">Visão geral do negócio</p>
      </div>

      {kpis && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="shadow-sm border-slate-200 hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Total de OS</CardTitle>
                <FileText className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900" data-testid="kpi-total-os">{kpis.total_os}</div>
                <p className="text-xs text-slate-500 mt-1">Todas as ordens</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">OS Abertas</CardTitle>
                <Clock className="h-5 w-5 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900" data-testid="kpi-os-abertas">{kpis.os_abertas}</div>
                <p className="text-xs text-slate-500 mt-1">Em andamento</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Concluídas (Mês)</CardTitle>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900" data-testid="kpi-os-concluidas">{kpis.os_concluidas_mes}</div>
                <p className="text-xs text-slate-500 mt-1">No mês atual</p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200 hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Receita do Mês</CardTitle>
                <DollarSign className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900" data-testid="kpi-receita">{formatCurrency(kpis.receita_mes)}</div>
                <p className="text-xs text-slate-500 mt-1">Faturamento</p>
              </CardContent>
            </Card>
          </div>

          {/* Financial Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle className="text-lg">Resultado Financeiro</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <span className="text-sm text-slate-600">Receitas</span>
                  </div>
                  <span className="text-lg font-semibold text-green-600">{formatCurrency(kpis.receita_mes)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <TrendingDown className="h-5 w-5 text-red-600" />
                    <span className="text-sm text-slate-600">Despesas</span>
                  </div>
                  <span className="text-lg font-semibold text-red-600">{formatCurrency(kpis.despesa_mes)}</span>
                </div>
                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-medium text-slate-900">Resultado</span>
                    <span className={`text-xl font-bold ${kpis.resultado >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(kpis.resultado)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {osStats && (
              <Card className="shadow-sm border-slate-200">
                <CardHeader>
                  <CardTitle className="text-lg">OS por Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(osStats).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${
                            status === 'concluida' ? 'bg-green-500' :
                            status === 'em_execucao' ? 'bg-blue-500' :
                            status === 'pendente' ? 'bg-yellow-500' :
                            status === 'pausada' ? 'bg-red-500' :
                            'bg-slate-400'
                          }`} />
                          <span className="text-sm text-slate-600 capitalize">
                            {status.replace('_', ' ')}
                          </span>
                        </div>
                        <span className="text-lg font-semibold text-slate-900">{count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
