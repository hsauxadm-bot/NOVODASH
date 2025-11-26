import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Fuel, TrendingUp, Plus, Droplet } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Abastecimentos = ({ user }) => {
  const [abastecimentos, setAbastecimentos] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    data: new Date().toISOString().split('T')[0],
    litros: '',
    valor_total: '',
    km_atual: '',
    posto: '',
    motorista_nome: user?.name || ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [abastRes, veicRes] = await Promise.all([
        axios.get(`${API}/abastecimentos`),
        axios.get(`${API}/veiculos`)
      ]);
      setAbastecimentos(abastRes.data || []);
      setVeiculos(veicRes.data || []);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const veiculo = veiculos.find(v => v.id === formData.veiculo_id);
      
      const payload = {
        ...formData,
        veiculo_placa: veiculo?.placa || '',
        litros: parseFloat(formData.litros),
        valor_total: parseFloat(formData.valor_total),
        km_atual: parseFloat(formData.km_atual)
      };
      
      await axios.post(`${API}/abastecimentos`, payload);
      toast.success('Abastecimento registrado!');
      setDialogOpen(false);
      resetForm();
      carregarDados();
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error.response?.data?.detail || 'Erro ao registrar abastecimento');
    }
  };

  const resetForm = () => {
    setFormData({
      veiculo_id: '',
      data: new Date().toISOString().split('T')[0],
      litros: '',
      valor_total: '',
      km_atual: '',
      posto: '',
      motorista_nome: user?.name || ''
    });
  };

  const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('pt-BR');

  const calcularPrecoLitro = () => {
    if (formData.valor_total && formData.litros) {
      return (parseFloat(formData.valor_total) / parseFloat(formData.litros)).toFixed(2);
    }
    return '0.00';
  };

  const stats = {
    totalLitros: abastecimentos.reduce((sum, a) => sum + (a.litros || 0), 0),
    totalGasto: abastecimentos.reduce((sum, a) => sum + (a.valor_total || 0), 0),
    mediaKmL: abastecimentos.filter(a => a.km_l).length > 0
      ? abastecimentos.filter(a => a.km_l).reduce((sum, a) => sum + a.km_l, 0) / abastecimentos.filter(a => a.km_l).length
      : 0,
    precoMedio: abastecimentos.length > 0
      ? abastecimentos.reduce((sum, a) => sum + (a.valor_total / a.litros), 0) / abastecimentos.length
      : 0
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Abastecimentos</h1>
          <p className="text-slate-600">Controle de combustível e consumo</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Registrar Abastecimento
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Novo Abastecimento</DialogTitle>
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
                  <Label>Data *</Label>
                  <Input 
                    type="date"
                    value={formData.data}
                    onChange={(e) => setFormData({...formData, data: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Litros *</Label>
                  <Input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.litros}
                    onChange={(e) => setFormData({...formData, litros: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label>Valor Total (R$) *</Label>
                  <Input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.valor_total}
                    onChange={(e) => setFormData({...formData, valor_total: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label>Preço/Litro</Label>
                  <Input 
                    type="text"
                    value={`R$ ${calcularPrecoLitro()}`}
                    disabled
                    className="bg-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>KM Atual do Veículo *</Label>
                  <Input 
                    type="number"
                    placeholder="Quilometragem atual"
                    value={formData.km_atual}
                    onChange={(e) => setFormData({...formData, km_atual: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label>Posto</Label>
                  <Input 
                    placeholder="Nome do posto"
                    value={formData.posto}
                    onChange={(e) => setFormData({...formData, posto: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <Label>Motorista</Label>
                <Input 
                  placeholder="Nome do motorista"
                  value={formData.motorista_nome}
                  onChange={(e) => setFormData({...formData, motorista_nome: e.target.value})}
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
                  Registrar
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
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Droplet className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Abastecido</p>
                <p className="text-2xl font-bold text-blue-600">{stats.totalLitros.toFixed(2)} L</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <Fuel className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Gasto Total</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalGasto)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Média km/L</p>
                <p className="text-2xl font-bold text-purple-600">{stats.mediaKmL.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 p-3 rounded-lg">
                <Fuel className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Preço Médio/L</p>
                <p className="text-2xl font-bold text-orange-600">{formatCurrency(stats.precoMedio)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Histórico de Abastecimentos</CardTitle></CardHeader>
          <CardContent>
            {loading ? <div>Carregando...</div> : abastecimentos.length === 0 ? <div className="text-center py-8 text-slate-500">Nenhum abastecimento registrado</div> : (
              <div className="space-y-3">
                {abastecimentos.map((abast) => (
                  <Card key={abast.id} className="bg-slate-50">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{abast.veiculo_placa}</p>
                          <p className="text-sm text-slate-600">{formatDate(abast.data)}</p>
                          <p className="text-xs text-slate-500">{abast.motorista_nome}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatCurrency(abast.valor_total)}</p>
                          <p className="text-sm text-slate-600">{abast.litros.toFixed(2)} L</p>
                          {abast.km_l && (
                            <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
                              <TrendingUp className="w-3 h-3" />
                              {abast.km_l.toFixed(2)} km/L
                            </div>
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
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Fuel className="w-5 h-5" />Estatísticas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-blue-50 rounded">
              <p className="text-sm text-slate-600">Total Abastecido</p>
              <p className="text-2xl font-bold text-blue-600">{abastecimentos.reduce((sum, a) => sum + a.litros, 0).toFixed(2)} L</p>
            </div>
            <div className="p-3 bg-green-50 rounded">
              <p className="text-sm text-slate-600">Gasto Total</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(abastecimentos.reduce((sum, a) => sum + a.valor_total, 0))}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Abastecimentos;