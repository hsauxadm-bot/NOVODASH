import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import '@/App.css';
import { Toaster } from '@/components/ui/sonner';
import { Toaster as HotToaster } from 'react-hot-toast';

// Layouts
import Layout from '@/components/Layout';

// Pages
import Login from '@/pages/Login';
import DashboardAdm from '@/pages/DashboardAdm';
import Clientes from '@/pages/Clientes';
import Equipes from '@/pages/Equipes';
import OrdemServico from '@/pages/OrdemServico';
import OrdemServicoDetalhes from '@/pages/OrdemServicoDetalhes';
import TecnicoApp from '@/pages/TecnicoApp';
import DespesasCampo from '@/pages/DespesasCampo';
import Leads from '@/pages/Leads';
import Orcamentos from '@/pages/Orcamentos';
import DashboardObras from '@/pages/DashboardObras';
import Frota from '@/pages/Frota';
import DashboardFrota from '@/pages/DashboardFrota';
import Jornadas from '@/pages/Jornadas';
import DespesasViagem from '@/pages/DespesasViagem';
import VeiculoDetalhes from '@/pages/VeiculoDetalhes';
import DashboardRH from '@/pages/DashboardRH';
import FuncionariosRH from '@/pages/FuncionariosRH';
import CargosRH from '@/pages/CargosRH';
import NovoFuncionarioRH from '@/pages/NovoFuncionarioRH';
import EditarFuncionarioRH from '@/pages/EditarFuncionarioRH';
import Oficinas from '@/pages/Oficinas';
import Abastecimentos from '@/pages/Abastecimentos';
import Viagens from '@/pages/Viagens';
import Manutencoes from '@/pages/Manutencoes';
import OutrasDespesas from '@/pages/OutrasDespesas';
import Treinamentos from '@/pages/Treinamentos';
import Inventario from '@/pages/Inventario';
import Financeiro from '@/pages/Financeiro';
import OrdensServico from '@/pages/OrdensServico';
import CusteioDespesas from '@/pages/CusteioDespesas';
import ControleFormularios from '@/pages/ControleFormularios';
import NovoFormulario from '@/pages/NovoFormulario';
import EditarFormulario from '@/pages/EditarFormulario';
import Rastreamento from '@/pages/Rastreamento';
import Configuracoes from '@/pages/Configuracoes';
import EquipeTracking from '@/pages/EquipeTracking';
import ListaOS from '@/pages/ListaOS';
import NovaOS from '@/pages/NovaOS';
import DetalhesOS from '@/pages/DetalhesOS';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Configure axios to send cookies
axios.defaults.withCredentials = true;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.log('Not authenticated');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="App">
      <Toaster position="top-right" />
      <HotToaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login setUser={setUser} />} />
          
          {/* Rota pública para equipes (não requer autenticação central) */}
          <Route path="/equipe-tracking" element={<EquipeTracking />} />
          
          <Route
            path="/*"
            element={
              user ? (
                <Layout user={user} setUser={setUser}>
                  <Routes>
                    <Route path="/" element={
                      user.role === 'tecnico' ? 
                        <Navigate to="/tecnico" replace /> : 
                        <DashboardAdm user={user} />
                    } />
                    <Route path="/clientes" element={<Clientes />} />
                    <Route path="/equipes" element={<Equipes />} />
                    <Route path="/os" element={<ListaOS user={user} />} />
                    <Route path="/os/nova" element={<NovaOS user={user} />} />
                    <Route path="/os/:id" element={<DetalhesOS user={user} />} />
                    <Route path="/tecnico" element={<TecnicoApp user={user} />} />
                    <Route path="/despesas" element={<DespesasCampo user={user} />} />
                    <Route path="/leads" element={<Leads />} />
                    <Route path="/orcamentos" element={<Orcamentos />} />
                    <Route path="/dashboard-obras" element={<DashboardObras user={user} />} />
                    <Route path="/frota" element={<Frota user={user} />} />
                    <Route path="/frota/dashboard" element={<DashboardFrota user={user} />} />
                    <Route path="/veiculo/:id" element={<VeiculoDetalhes user={user} />} />
                    <Route path="/jornadas" element={<Jornadas user={user} />} />
                    <Route path="/despesas-viagem" element={<DespesasViagem user={user} />} />
                    <Route path="/oficinas" element={<Oficinas user={user} />} />
                    <Route path="/abastecimentos" element={<Abastecimentos user={user} />} />
                    <Route path="/manutencoes" element={<Manutencoes user={user} />} />
                    <Route path="/rh/dashboard" element={<DashboardRH user={user} />} />
                    <Route path="/rh/funcionarios" element={<FuncionariosRH user={user} />} />
                    <Route path="/rh/funcionarios/novo" element={<NovoFuncionarioRH user={user} />} />
                    <Route path="/rh/funcionarios/:id/editar" element={<EditarFuncionarioRH user={user} />} />
                    <Route path="/rh/cargos" element={<CargosRH user={user} />} />
                    <Route path="/rh/treinamentos" element={<Treinamentos user={user} />} />
                    <Route path="/viagens" element={<Viagens user={user} />} />
                    <Route path="/outras-despesas" element={<OutrasDespesas user={user} />} />
                    <Route path="/inventario" element={<Inventario user={user} />} />
                    <Route path="/financeiro" element={<Financeiro user={user} />} />
                    <Route path="/ordens-servico" element={<OrdensServico user={user} />} />
                    <Route path="/custeio-despesas" element={<CusteioDespesas user={user} />} />
                    <Route path="/admin/formularios" element={<ControleFormularios user={user} />} />
                    <Route path="/admin/formularios/novo" element={<NovoFormulario user={user} />} />
                    <Route path="/admin/formularios/editar/:id" element={<EditarFormulario user={user} />} />
                    <Route path="/rastreamento" element={<Rastreamento user={user} />} />
                    <Route path="/configuracoes" element={<Configuracoes user={user} />} />
                  </Routes>
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
