import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Wrench, Plus, Calendar, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Manutencoes = ({ user }) => {
  const [manutencoes, setManutencoes] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [oficinas, setOficinas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState('todas');
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    tipo: 'preventiva',
    descricao: '',
    oficina_id: '',
    data_agendada: '',
    km_veiculo: '',
    status: 'agendada'
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [manutRes, veicRes, oficRes] = await Promise.all([
        axios.get(`${API}/manutencoes`),
        axios.get(`${API}/veiculos`),
        axios.get(`${API}/oficinas`)
      ]);
      
      setManutencoes(manutRes.data || []);
      setVeiculos(veicRes.data || []);
      setOficinas(oficRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const veiculo = veiculos.find(v => v.id === formData.veiculo_id);
      const oficina = oficinas.find(o => o.id === formData.oficina_id);
      
      const payload = {
        ...formData,
        veiculo_placa: veiculo?.placa || '',
        oficina_nome: oficina?.nome || '',
        km_veiculo: parseFloat(formData.km_veiculo) || 0
      };
      
      await axios.post(`${API}/manutencoes`, payload);
      toast.success('Manutenção agendada com sucesso!');
      setDialogOpen(false);
      resetForm();
      carregarDados();
    } catch (error) {
      console.error('Erro ao agendar manutenção:', error);
      toast.error(error.response?.data?.detail || 'Erro ao agendar manutenção');
    }
  };

  const resetForm = () => {
    setFormData({
      veiculo_id: '',
      tipo: 'preventiva',
      descricao: '',
      oficina_id: '',
      data_agendada: '',
      km_veiculo: '',
      status: 'agendada'
    });
  };

  const handleStatusChange = async (manutencaoId, novoStatus) => {
    try {
      await axios.put(`${API}/manutencoes/${manutencaoId}`, { status: novoStatus });
      toast.success('Status atualizado!');
      carregarDados();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      agendada: { color: 'bg-blue-500', icon: <Clock className="w-3 h-3" />, text: 'Agendada' },
      em_andamento: { color: 'bg-yellow-500', icon: <AlertCircle className="w-3 h-3" />, text: 'Em Andamento' },
      concluida: { color: 'bg-green-500', icon: <CheckCircle className="w-3 h-3" />, text: 'Concluída' },
      cancelada: { color: 'bg-gray-500', icon: null, text: 'Cancelada' }
    };
    
    const badge = badges[status] || badges.agendada;
    return (
      <Badge className={`${badge.color} flex items-center gap-1`}>
        {badge.icon}
        {badge.text}
      </Badge>
    );
  };

  const getTipoBadge = (tipo) => {
    const colors = {
      preventiva: 'bg-blue-100 text-blue-800',
      corretiva: 'bg-red-100 text-red-800',
      revisao: 'bg-purple-100 text-purple-800'
    };
    return <Badge variant="outline" className={colors[tipo] || colors.preventiva}>{tipo.charAt(0).toUpperCase() + tipo.slice(1)}</Badge>;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  const manutencoesFiltradasPorStatus = manutencoes.filter(m => {
    if (filtroStatus === 'todas') return true;
    return m.status === filtroStatus;
  });

  const stats = {
    total: manutencoes.length,
    agendadas: manutencoes.filter(m => m.status === 'agendada').length,
    em_andamento: manutencoes.filter(m => m.status === 'em_andamento').length,
    concluidas: manutencoes.filter(m => m.status === 'concluida').length
  };

  if (loading) {
    return <div className="p-6">Carregando...</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Manutenções</h1>
          <p className="text-slate-600">Gestão de manutenções preventivas e corretivas</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Agendar Manutenção
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Agendar Nova Manutenção</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Veículo *</Label>
                  <Select value={formData.veiculo_id} onValueChange={(value) => setFormData({...formData, veiculo_id: value})} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o veículo" />
                    </SelectTrigger>
                    <SelectContent>
                      {veiculos.map(v => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.placa} - {v.modelo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tipo de Manutenção *</Label>
                  <Select value={formData.tipo} onValueChange={(value) => setFormData({...formData, tipo: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="preventiva">Preventiva</SelectItem>
                      <SelectItem value="corretiva">Corretiva</SelectItem>
                      <SelectItem value="revisao">Revisão</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Descrição *</Label>
                <Textarea 
                  placeholder="Descreva o serviço a ser realizado..."
                  value={formData.descricao}
                  onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                  required
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Oficina *</Label>
                  <Select value={formData.oficina_id} onValueChange={(value) => setFormData({...formData, oficina_id: value})} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a oficina" />
                    </SelectTrigger>
                    <SelectContent>
                      {oficinas.map(o => (
                        <SelectItem key={o.id} value={o.id}>
                          {o.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Data Agendada *</Label>
                  <Input 
                    type="date"
                    value={formData.data_agendada}
                    onChange={(e) => setFormData({...formData, data_agendada: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div>
                <Label>KM do Veículo</Label>
                <Input 
                  type="number"
                  placeholder="Quilometragem atual"
                  value={formData.km_veiculo}
                  onChange={(e) => setFormData({...formData, km_veiculo: e.target.value})}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => { setDialogOpen(false); resetForm(); }}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  Agendar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">Total</p>
              <p className="text-3xl font-bold text-slate-900">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">Agendadas</p>
              <p className="text-3xl font-bold text-blue-600">{stats.agendadas}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">Em Andamento</p>
              <p className="text-3xl font-bold text-yellow-600">{stats.em_andamento}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">Concluídas</p>
              <p className="text-3xl font-bold text-green-600">{stats.concluidas}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        <Button 
          variant={filtroStatus === 'todas' ? 'default' : 'outline'} 
          onClick={() => setFiltroStatus('todas')}
          size="sm"
        >
          Todas
        </Button>
        <Button 
          variant={filtroStatus === 'agendada' ? 'default' : 'outline'} 
          onClick={() => setFiltroStatus('agendada')}
          size="sm"
        >
          Agendadas
        </Button>
        <Button 
          variant={filtroStatus === 'em_andamento' ? 'default' : 'outline'} 
          onClick={() => setFiltroStatus('em_andamento')}
          size="sm"
        >
          Em Andamento
        </Button>
        <Button 
          variant={filtroStatus === 'concluida' ? 'default' : 'outline'} 
          onClick={() => setFiltroStatus('concluida')}
          size="sm"
        >
          Concluídas
        </Button>
      </div>

      {/* Lista de Manutenções */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Manutenções</CardTitle>
        </CardHeader>
        <CardContent>
          {manutencoesFiltradasPorStatus.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Wrench className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>Nenhuma manutenção {filtroStatus !== 'todas' ? filtroStatus : 'registrada'}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {manutencoesFiltradasPorStatus.map((manutencao) => (
                <Card key={manutencao.id} className="bg-slate-50 hover:bg-slate-100 transition-colors">
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="bg-orange-100 p-2 rounded">
                            <Wrench className="w-5 h-5 text-orange-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-lg">{manutencao.veiculo_placa}</span>
                              {getTipoBadge(manutencao.tipo)}
                              {getStatusBadge(manutencao.status)}
                            </div>
                            <p className="text-sm text-slate-600">{manutencao.descricao}</p>
                          </div>
                        </div>
                        
                        <div className="ml-12 space-y-1 text-sm text-slate-600">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>Agendada: {formatDate(manutencao.data_agendada)}</span>
                          </div>
                          {manutencao.oficina_nome && (
                            <div className="flex items-center gap-2">
                              <Wrench className="w-4 h-4" />
                              <span>{manutencao.oficina_nome}</span>
                            </div>
                          )}
                          {manutencao.km_veiculo && (
                            <div>KM: {manutencao.km_veiculo.toLocaleString('pt-BR')}</div>
                          )}
                        </div>
                      </div>

                      <div className="text-right space-y-2">
                        {manutencao.custo && (
                          <div>
                            <p className="text-sm text-slate-600">Custo</p>
                            <p className="text-xl font-bold text-slate-900">{formatCurrency(manutencao.custo)}</p>
                          </div>
                        )}
                        
                        {manutencao.status !== 'concluida' && manutencao.status !== 'cancelada' && (
                          <Select 
                            value={manutencao.status} 
                            onValueChange={(value) => handleStatusChange(manutencao.id, value)}
                          >
                            <SelectTrigger className="w-[180px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="agendada">Agendada</SelectItem>
                              <SelectItem value="em_andamento">Em Andamento</SelectItem>
                              <SelectItem value="concluida">Concluída</SelectItem>
                              <SelectItem value="cancelada">Cancelada</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Manutencoes;
