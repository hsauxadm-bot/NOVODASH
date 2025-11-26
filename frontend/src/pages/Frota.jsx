import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Truck, Plus, AlertTriangle, Wrench, DollarSign, Calendar, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Frota = ({ user }) => {
  const [veiculos, setVeiculos] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [veiculoSelecionado, setVeiculoSelecionado] = useState(null);
  
  const [formData, setFormData] = useState({
    // Dados gerais
    codigo_interno: '',
    tipo: 'carro',
    placa: '',
    renavam: '',
    marca: '',
    modelo: '',
    ano_fabricacao: new Date().getFullYear(),
    ano_modelo: new Date().getFullYear(),
    cor: '',
    chassi: '',
    categoria_uso: 'equipes_tecnicas',
    // Parâmetros
    km_inicial: 0,
    intervalo_revisao_km: 10000,
    intervalo_revisao_meses: 6,
    // Documentação
    data_vencimento_ipva: '',
    data_vencimento_licenciamento: '',
    data_vencimento_seguro_obrigatorio: ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [veiculosRes, dashboardRes] = await Promise.all([
        axios.get(`${API_URL}/api/veiculos`),
        axios.get(`${API_URL}/api/dashboard-frota`)
      ]);
      
      setVeiculos(veiculosRes.data);
      setDashboardData(dashboardRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados da frota');
    } finally {
      setLoading(false);
    }
  };

  const handleCriarVeiculo = async (e) => {
    e.preventDefault();
    
    try {
      await axios.post(`${API_URL}/api/veiculos`, formData);
      toast.success('Veículo cadastrado com sucesso!');
      setDialogAberto(false);
      setFormData({
        placa: '',
        modelo: '',
        ano: new Date().getFullYear(),
        cor: '',
        km_inicial: 0
      });
      carregarDados();
    } catch (error) {
      console.error('Erro ao criar veículo:', error);
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar veículo');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      disponivel: <Badge className="bg-green-500">Disponível</Badge>,
      em_uso: <Badge className="bg-blue-500">Em Uso</Badge>,
      manutencao: <Badge className="bg-yellow-500">Manutenção</Badge>,
      inativo: <Badge className="bg-gray-500">Inativo</Badge>
    };
    return badges[status] || <Badge>{status}</Badge>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900">Gestão de Frota</h1>
        {['admin', 'supervisor'].includes(user?.role) && (
          <Button onClick={() => setDialogAberto(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Cadastrar Veículo
          </Button>
        )}
      </div>

      {/* Cards de Resumo */}
      {dashboardData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Total de Veículos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{dashboardData.resumo.total_veiculos}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Em Uso</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{dashboardData.resumo.em_uso}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Disponíveis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{dashboardData.resumo.disponiveis}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Em Manutenção</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{dashboardData.resumo.em_manutencao}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Alertas para Admin */}
      {['admin', 'supervisor'].includes(user?.role) && dashboardData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alertas de Troca de Óleo */}
          {dashboardData.alertas.veiculos_troca_oleo.length > 0 && (
            <Card className="border-yellow-500">
              <CardHeader>
                <CardTitle className="flex items-center text-yellow-700">
                  <Wrench className="h-5 w-5 mr-2" />
                  Troca de Óleo Próxima
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dashboardData.alertas.veiculos_troca_oleo.map(v => (
                    <div key={v.id} className="flex justify-between items-center p-2 bg-yellow-50 rounded">
                      <div>
                        <div className="font-semibold">{v.placa} - {v.modelo}</div>
                        <div className="text-sm text-slate-600">
                          {Math.round(v.km_proxima_troca_oleo - v.km_atual)} km restantes
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Alertas de Licenciamento */}
          {dashboardData.alertas.veiculos_licenciamento.length > 0 && (
            <Card className="border-red-500">
              <CardHeader>
                <CardTitle className="flex items-center text-red-700">
                  <Calendar className="h-5 w-5 mr-2" />
                  Licenciamento Próximo do Vencimento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dashboardData.alertas.veiculos_licenciamento.map(v => (
                    <div key={v.id} className="flex justify-between items-center p-2 bg-red-50 rounded">
                      <div>
                        <div className="font-semibold">{v.placa} - {v.modelo}</div>
                        <div className="text-sm text-slate-600">
                          Vence em {v.dias_restantes} dia(s) - {v.data_vencimento_licenciamento}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Multas Pendentes */}
          {dashboardData.alertas.multas_pendentes.length > 0 && (
            <Card className="border-orange-500">
              <CardHeader>
                <CardTitle className="flex items-center text-orange-700">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  Multas Pendentes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dashboardData.alertas.multas_pendentes.slice(0, 5).map(m => (
                    <div key={m.id} className="flex justify-between items-center p-2 bg-orange-50 rounded">
                      <div>
                        <div className="font-semibold">{m.veiculo_placa}</div>
                        <div className="text-sm text-slate-600">{m.descricao_infracao}</div>
                        <div className="text-xs text-slate-500">Motorista: {m.motorista_nome}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-orange-700">R$ {m.valor.toFixed(2)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Veículos com Ocorrência */}
          {dashboardData.alertas.veiculos_com_ocorrencia.length > 0 && (
            <Card className="border-red-500">
              <CardHeader>
                <CardTitle className="flex items-center text-red-700">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  Veículos com Ocorrências
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dashboardData.alertas.veiculos_com_ocorrencia.map(v => (
                    <div key={v.id} className="flex justify-between items-center p-2 bg-red-50 rounded">
                      <div>
                        <div className="font-semibold">{v.placa} - {v.modelo}</div>
                        <div className="text-sm text-slate-600">{v.alerta_descricao}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Lista de Veículos */}
      <Card>
        <CardHeader>
          <CardTitle>Veículos Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {veiculos.map(veiculo => (
              <Card key={veiculo.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <Truck className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">{veiculo.placa}</h3>
                        <p className="text-sm text-slate-600">{veiculo.modelo}</p>
                      </div>
                    </div>
                    {veiculo.tem_alerta && (
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Ano:</span>
                      <span className="font-semibold">{veiculo.ano}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Cor:</span>
                      <span className="font-semibold">{veiculo.cor}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">KM Atual:</span>
                      <span className="font-semibold">{veiculo.km_atual.toLocaleString('pt-BR')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Status:</span>
                      {getStatusBadge(veiculo.status)}
                    </div>
                    {veiculo.motorista_atual_nome && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Motorista:</span>
                        <span className="font-semibold text-blue-600">{veiculo.motorista_atual_nome}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-4">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                      onClick={() => window.location.href = `/veiculo/${veiculo.id}`}
                    >
                      Ver Detalhes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Dialog de Cadastro */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cadastrar Novo Veículo</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleCriarVeiculo} className="space-y-4">
            <div>
              <Label htmlFor="placa">Placa *</Label>
              <Input
                id="placa"
                value={formData.placa}
                onChange={(e) => setFormData({...formData, placa: e.target.value.toUpperCase()})}
                placeholder="ABC-1234"
                maxLength={8}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="modelo">Modelo *</Label>
              <Input
                id="modelo"
                value={formData.modelo}
                onChange={(e) => setFormData({...formData, modelo: e.target.value})}
                placeholder="Fiat Strada"
                required
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="ano">Ano *</Label>
                <Input
                  id="ano"
                  type="number"
                  value={formData.ano}
                  onChange={(e) => setFormData({...formData, ano: parseInt(e.target.value)})}
                  min={1990}
                  max={new Date().getFullYear() + 1}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="cor">Cor *</Label>
                <Input
                  id="cor"
                  value={formData.cor}
                  onChange={(e) => setFormData({...formData, cor: e.target.value})}
                  placeholder="Branco"
                  required
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="km_inicial">KM Inicial *</Label>
              <Input
                id="km_inicial"
                type="number"
                value={formData.km_inicial}
                onChange={(e) => setFormData({...formData, km_inicial: parseFloat(e.target.value)})}
                min={0}
                required
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogAberto(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                Cadastrar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Frota;
