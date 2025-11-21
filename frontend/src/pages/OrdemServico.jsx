import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Plus, Search, MapPin, Calendar, User } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const statusColors = {
  pendente: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  em_deslocamento: 'bg-blue-100 text-blue-800 border-blue-300',
  em_execucao: 'bg-purple-100 text-purple-800 border-purple-300',
  pausada: 'bg-red-100 text-red-800 border-red-300',
  concluida: 'bg-green-100 text-green-800 border-green-300',
  faturada: 'bg-emerald-100 text-emerald-800 border-emerald-300'
};

const prioridadeColors = {
  baixa: 'bg-slate-100 text-slate-700',
  media: 'bg-yellow-100 text-yellow-700',
  alta: 'bg-orange-100 text-orange-700',
  critica: 'bg-red-100 text-red-700'
};

const OrdemServico = ({ user }) => {
  const [ordens, setOrdens] = useState([]);
  const [filteredOrdens, setFilteredOrdens] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    cliente_id: '',
    tipo_servico: 'instalacao',
    descricao: '',
    prioridade: 'media',
    data_agendamento: '',
    materiais_previstos: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (search) {
      const filtered = ordens.filter(os => 
        os.cliente_nome.toLowerCase().includes(search.toLowerCase()) ||
        os.tipo_servico.toLowerCase().includes(search.toLowerCase()) ||
        os.endereco.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredOrdens(filtered);
    } else {
      setFilteredOrdens(ordens);
    }
  }, [search, ordens]);

  const fetchData = async () => {
    try {
      const [osRes, clientesRes] = await Promise.all([
        axios.get(`${API}/os`),
        axios.get(`${API}/clientes`)
      ]);
      
      setOrdens(osRes.data);
      setFilteredOrdens(osRes.data);
      setClientes(clientesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOS = async (e) => {
    e.preventDefault();
    
    try {
      const cliente = clientes.find(c => c.id === formData.cliente_id);
      if (!cliente) {
        toast.error('Cliente não encontrado');
        return;
      }

      const osData = {
        cliente_id: cliente.id,
        cliente_nome: cliente.nome,
        tipo_servico: formData.tipo_servico,
        descricao: formData.descricao,
        endereco: cliente.endereco,
        latitude: cliente.latitude,
        longitude: cliente.longitude,
        prioridade: formData.prioridade,
        data_agendamento: formData.data_agendamento ? new Date(formData.data_agendamento).toISOString() : null,
        materiais_previstos: formData.materiais_previstos || null,
        status: 'pendente'
      };

      await axios.post(`${API}/os`, osData);
      
      toast.success('OS criada com sucesso!');
      setDialogOpen(false);
      setFormData({
        cliente_id: '',
        tipo_servico: 'instalacao',
        descricao: '',
        prioridade: 'media',
        data_agendamento: '',
        materiais_previstos: ''
      });
      
      fetchData();
    } catch (error) {
      console.error('Error creating OS:', error);
      toast.error('Erro ao criar OS');
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      pendente: 'Pendente',
      em_deslocamento: 'Em Deslocamento',
      em_execucao: 'Em Execução',
      pausada: 'Pausada',
      concluida: 'Concluída',
      faturada: 'Faturada'
    };
    return labels[status] || status;
  };

  const getTipoServicoLabel = (tipo) => {
    const labels = {
      instalacao: 'Instalação',
      manutencao: 'Manutenção',
      vistoria: 'Vistoria',
      emergencial: 'Emergencial'
    };
    return labels[tipo] || tipo;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="os-page-title">Ordens de Serviço</h1>
          <p className="text-slate-600 mt-1">Gerencie todas as ordens de serviço</p>
        </div>
        
        {['admin', 'vendas'].includes(user?.role) && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700" data-testid="create-os-button">
                <Plus className="mr-2 h-4 w-4" />
                Nova OS
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Criar Nova Ordem de Serviço</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateOS} className="space-y-4">
                <div>
                  <Label htmlFor="cliente_id">Cliente</Label>
                  <Select value={formData.cliente_id} onValueChange={(value) => setFormData({...formData, cliente_id: value})} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {clientes.map(cliente => (
                        <SelectItem key={cliente.id} value={cliente.id}>
                          {cliente.nome} - {cliente.tipo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="tipo_servico">Tipo de Serviço</Label>
                  <Select value={formData.tipo_servico} onValueChange={(value) => setFormData({...formData, tipo_servico: value})} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instalacao">Instalação</SelectItem>
                      <SelectItem value="manutencao">Manutenção</SelectItem>
                      <SelectItem value="vistoria">Vistoria</SelectItem>
                      <SelectItem value="emergencial">Emergencial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="descricao">Descrição</Label>
                  <Textarea
                    id="descricao"
                    value={formData.descricao}
                    onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                    placeholder="Descreva o serviço a ser realizado..."
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="prioridade">Prioridade</Label>
                    <Select value={formData.prioridade} onValueChange={(value) => setFormData({...formData, prioridade: value})} required>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="baixa">Baixa</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="alta">Alta</SelectItem>
                        <SelectItem value="critica">Crítica</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="data_agendamento">Data Agendamento</Label>
                    <Input
                      id="data_agendamento"
                      type="datetime-local"
                      value={formData.data_agendamento}
                      onChange={(e) => setFormData({...formData, data_agendamento: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="materiais_previstos">Materiais Previstos</Label>
                  <Textarea
                    id="materiais_previstos"
                    value={formData.materiais_previstos}
                    onChange={(e) => setFormData({...formData, materiais_previstos: e.target.value})}
                    placeholder="Liste os materiais necessários..."
                    rows={2}
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    Criar OS
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
        <Input
          type="text"
          placeholder="Buscar por cliente, tipo de serviço ou endereço..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          data-testid="os-search-input"
        />
      </div>

      {/* OS List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredOrdens.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-slate-500">
              <p>Nenhuma ordem de serviço encontrada</p>
            </CardContent>
          </Card>
        ) : (
          filteredOrdens.map((os) => (
            <Card 
              key={os.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer border-l-4" 
              style={{ borderLeftColor: os.prioridade === 'critica' ? '#dc2626' : os.prioridade === 'alta' ? '#ea580c' : '#64748b' }}
              onClick={() => navigate(`/os/${os.id}`)}
              data-testid={`os-card-${os.id}`}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-lg font-semibold text-slate-900">{os.cliente_nome}</h3>
                      <Badge className={prioridadeColors[os.prioridade]}>
                        {os.prioridade}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-sm text-slate-600">
                      <p className="flex items-center">
                        <span className="font-medium mr-2">Tipo:</span>
                        {getTipoServicoLabel(os.tipo_servico)}
                      </p>
                      <p className="flex items-start">
                        <MapPin className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                        {os.endereco}
                      </p>
                      <p className="text-slate-700">{os.descricao}</p>
                      
                      {os.tecnico_nome && (
                        <p className="flex items-center">
                          <User className="h-4 w-4 mr-2" />
                          <span className="font-medium">Técnico:</span>
                          <span className="ml-1">{os.tecnico_nome}</span>
                        </p>
                      )}
                      
                      {os.data_agendamento && (
                        <p className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2" />
                          <span className="font-medium">Agendado:</span>
                          <span className="ml-1">{new Date(os.data_agendamento).toLocaleString('pt-BR')}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <Badge className={`${statusColors[os.status]} border`}>
                      {getStatusLabel(os.status)}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default OrdemServico;
