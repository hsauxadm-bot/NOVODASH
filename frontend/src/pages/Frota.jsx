import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Truck, Plus, Search, Edit, Trash2, AlertCircle, CheckCircle, Wrench } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Frota = ({ user }) => {
  const [veiculos, setVeiculos] = useState([]);
  const [equipes, setEquipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busca, setBusca] = useState('');
  const [veiculoEdit, setVeiculoEdit] = useState(null);

  const [formData, setFormData] = useState({
    tipo: 'carro',
    placa: '',
    marca: '',
    modelo: '',
    ano_fabricacao: new Date().getFullYear(),
    ano_modelo: new Date().getFullYear(),
    cor: '',
    km_inicial: 0,
    categoria_uso: 'equipes_tecnicas'
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const [veiculosRes, equipesRes] = await Promise.all([
        axios.get(`${API}/veiculos`),
        axios.get(`${API}/equipes`)
      ]);
      setVeiculos(veiculosRes.data || []);
      setEquipes(equipesRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const getEquipeDoVeiculo = (veiculoId) => {
    return equipes.find(eq => eq.veiculo_id === veiculoId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (veiculoEdit) {
        await axios.put(`${API}/veiculos/${veiculoEdit.id}`, formData);
        toast.success('Veículo atualizado com sucesso!');
      } else {
        await axios.post(`${API}/veiculos`, formData);
        toast.success('Veículo cadastrado com sucesso!');
      }
      setDialogOpen(false);
      setVeiculoEdit(null);
      resetForm();
      carregarVeiculos();
    } catch (error) {
      console.error('Erro ao salvar veículo:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar veículo');
    }
  };

  const handleEdit = (veiculo) => {
    setVeiculoEdit(veiculo);
    setFormData({
      tipo: veiculo.tipo,
      placa: veiculo.placa,
      marca: veiculo.marca,
      modelo: veiculo.modelo,
      ano_fabricacao: veiculo.ano_fabricacao,
      ano_modelo: veiculo.ano_modelo,
      cor: veiculo.cor,
      km_inicial: veiculo.km_inicial,
      categoria_uso: veiculo.categoria_uso
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deseja realmente excluir este veículo?')) return;
    try {
      await axios.delete(`${API}/veiculos/${id}`);
      toast.success('Veículo excluído!');
      carregarVeiculos();
    } catch (error) {
      toast.error('Erro ao excluir veículo');
    }
  };

  const resetForm = () => {
    setFormData({
      tipo: 'carro',
      placa: '',
      marca: '',
      modelo: '',
      ano_fabricacao: new Date().getFullYear(),
      ano_modelo: new Date().getFullYear(),
      cor: '',
      km_inicial: 0,
      categoria_uso: 'equipes_tecnicas'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      disponivel: <Badge className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" />Disponível</Badge>,
      em_uso: <Badge className="bg-blue-500">Em Uso</Badge>,
      manutencao: <Badge className="bg-yellow-500"><Wrench className="w-3 h-3 mr-1" />Manutenção</Badge>,
      inativo: <Badge className="bg-gray-500">Inativo</Badge>
    };
    return badges[status] || <Badge>{status}</Badge>;
  };

  const veiculosFiltrados = veiculos.filter(v => 
    v.placa?.toLowerCase().includes(busca.toLowerCase()) ||
    v.modelo?.toLowerCase().includes(busca.toLowerCase()) ||
    v.marca?.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Gestão de Frota</h1>
          <p className="text-slate-600">Gerencie os veículos da empresa</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => { resetForm(); setVeiculoEdit(null); }}>
              <Plus className="w-4 h-4 mr-2" />
              Novo Veículo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{veiculoEdit ? 'Editar Veículo' : 'Cadastrar Novo Veículo'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tipo</Label>
                  <Select value={formData.tipo} onValueChange={(value) => setFormData({...formData, tipo: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="carro">Carro</SelectItem>
                      <SelectItem value="caminhonete">Caminhonete</SelectItem>
                      <SelectItem value="van">Van</SelectItem>
                      <SelectItem value="moto">Moto</SelectItem>
                      <SelectItem value="caminhao">Caminhão</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Placa *</Label>
                  <Input value={formData.placa} onChange={(e) => setFormData({...formData, placa: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Marca *</Label>
                  <Input value={formData.marca} onChange={(e) => setFormData({...formData, marca: e.target.value})} required />
                </div>
                <div>
                  <Label>Modelo *</Label>
                  <Input value={formData.modelo} onChange={(e) => setFormData({...formData, modelo: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Ano Fabricação</Label>
                  <Input type="number" value={formData.ano_fabricacao} onChange={(e) => setFormData({...formData, ano_fabricacao: parseInt(e.target.value)})} />
                </div>
                <div>
                  <Label>Ano Modelo</Label>
                  <Input type="number" value={formData.ano_modelo} onChange={(e) => setFormData({...formData, ano_modelo: parseInt(e.target.value)})} />
                </div>
                <div>
                  <Label>Cor</Label>
                  <Input value={formData.cor} onChange={(e) => setFormData({...formData, cor: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>KM Inicial</Label>
                  <Input type="number" value={formData.km_inicial} onChange={(e) => setFormData({...formData, km_inicial: parseFloat(e.target.value)})} />
                </div>
                <div>
                  <Label>Categoria de Uso</Label>
                  <Select value={formData.categoria_uso} onValueChange={(value) => setFormData({...formData, categoria_uso: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="equipes_tecnicas">Equipes Técnicas</SelectItem>
                      <SelectItem value="logistica">Logística</SelectItem>
                      <SelectItem value="administrativo">Administrativo</SelectItem>
                      <SelectItem value="diretoria">Diretoria</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancelar</Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input placeholder="Buscar por placa, modelo ou marca..." value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-10" />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Carregando...</div>
          ) : veiculosFiltrados.length === 0 ? (
            <div className="text-center py-8 text-slate-500">Nenhum veículo encontrado</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {veiculosFiltrados.map((veiculo) => (
                <Card key={veiculo.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-blue-100 p-3 rounded-lg">
                          <Truck className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{veiculo.placa}</h3>
                          <p className="text-sm text-slate-600">{veiculo.marca} {veiculo.modelo}</p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        {getStatusBadge(veiculo.status)}
                        {(() => {
                          const equipe = getEquipeDoVeiculo(veiculo.id);
                          return equipe ? (
                            <Badge className="bg-orange-500 text-xs">
                              Ocupado: {equipe.nome}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300 text-xs">
                              Disponível
                            </Badge>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="space-y-2 text-sm text-slate-600">
                      <div className="flex justify-between">
                        <span>Ano:</span>
                        <span className="font-medium">{veiculo.ano_modelo}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>KM Atual:</span>
                        <span className="font-medium">{veiculo.km_atual?.toLocaleString()} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Cor:</span>
                        <span className="font-medium">{veiculo.cor}</span>
                      </div>
                    </div>
                    {veiculo.tem_alerta && (
                      <div className="mt-4 p-2 bg-yellow-50 border border-yellow-200 rounded flex items-center gap-2 text-xs text-yellow-800">
                        <AlertCircle className="w-4 h-4" />
                        <span>{veiculo.alerta_descricao}</span>
                      </div>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(veiculo)} className="flex-1">
                        <Edit className="w-3 h-3 mr-1" />
                        Editar
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(veiculo.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                        <Trash2 className="w-3 h-3" />
                      </Button>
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

export default Frota;