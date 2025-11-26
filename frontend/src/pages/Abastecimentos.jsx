import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Fuel, TrendingUp, DollarSign, Activity } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Abastecimentos = ({ user }) => {
  const [abastecimentos, setAbastecimentos] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [filtroVeiculo, setFiltroVeiculo] = useState('');
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    data_hora: new Date().toISOString().slice(0, 16),
    posto_nome: '',
    cidade: '',
    uf: '',
    tipo_combustivel: 'gasolina',
    km_odometro: '',
    quantidade_litros: '',
    valor_por_litro: '',
    valor_total: '',
    forma_pagamento: 'cartao_frota',
    tanque_completo: true
  });

  useEffect(() => {
    carregarDados();
  }, [filtroVeiculo]);

  const carregarDados = async () => {
    try {
      const params = filtroVeiculo ? `?veiculo_id=${filtroVeiculo}` : '';
      const [abastRes, veiculosRes] = await Promise.all([
        axios.get(`${API_URL}/api/abastecimentos${params}`),
        axios.get(`${API_URL}/api/veiculos`)
      ]);
      
      setAbastecimentos(abastRes.data);
      setVeiculos(veiculosRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar abastecimentos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const veiculo = veiculos.find(v => v.id === formData.veiculo_id);
      if (!veiculo) {
        toast.error('Selecione um veículo');
        return;
      }

      const abastecimento = {
        ...formData,
        veiculo_placa: veiculo.placa,
        motorista_id: user.id,
        motorista_nome: user.name,
        km_odometro: parseFloat(formData.km_odometro),
        quantidade_litros: parseFloat(formData.quantidade_litros),
        valor_por_litro: parseFloat(formData.valor_por_litro),
        valor_total: parseFloat(formData.valor_total)
      };
      
      await axios.post(`${API_URL}/api/abastecimentos`, abastecimento);
      toast.success('Abastecimento registrado com sucesso!');
      
      setDialogAberto(false);
      resetForm();
      carregarDados();
    } catch (error) {
      console.error('Erro ao registrar abastecimento:', error);
      toast.error(error.response?.data?.detail || 'Erro ao registrar abastecimento');
    }
  };

  const resetForm = () => {
    setFormData({
      veiculo_id: '',
      data_hora: new Date().toISOString().slice(0, 16),
      posto_nome: '',
      cidade: '',
      uf: '',
      tipo_combustivel: 'gasolina',
      km_odometro: '',
      quantidade_litros: '',
      valor_por_litro: '',
      valor_total: '',
      forma_pagamento: 'cartao_frota',
      tanque_completo: true
    });
  };

  const calcularValorTotal = (litros, valorLitro) => {
    if (litros && valorLitro) {
      const total = parseFloat(litros) * parseFloat(valorLitro);
      setFormData({...formData, valor_total: total.toFixed(2)});
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Abastecimentos</h1>
          <p className="text-slate-600">Registro e controle de consumo de combustível</p>
        </div>
        <Button onClick={() => setDialogAberto(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Registrar Abastecimento
        </Button>
      </div>

      {/* Filtro */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Filtrar por Veículo</Label>
              <select
                value={filtroVeiculo}
                onChange={(e) => setFiltroVeiculo(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Todos os veículos</option>
                {veiculos.map(v => (
                  <option key={v.id} value={v.id}>{v.placa} - {v.modelo}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Abastecimentos */}
      <div className="space-y-4">
        {abastecimentos.map(abast => (
          <Card key={abast.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Veículo e Data */}
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Fuel className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-bold">{abast.veiculo_placa}</h3>
                      <p className="text-xs text-slate-600">
                        {new Date(abast.data_hora).toLocaleDateString('pt-BR')} às{' '}
                        {new Date(abast.data_hora).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">{abast.motorista_nome}</p>
                </div>

                {/* Combustível */}
                <div>
                  <p className="text-xs text-slate-500 mb-1">Combustível</p>
                  <p className="font-semibold">{abast.tipo_combustivel.toUpperCase()}</p>
                  <p className="text-sm">{abast.quantidade_litros.toFixed(2)} litros</p>
                  <p className="text-xs text-slate-600">R$ {abast.valor_por_litro.toFixed(2)}/L</p>
                </div>

                {/* KM e Consumo */}
                <div>
                  <p className="text-xs text-slate-500 mb-1">Odômetro</p>
                  <p className="font-semibold">{abast.km_odometro.toLocaleString('pt-BR')} km</p>
                  {abast.consumo_km_l && (
                    <>
                      <p className="text-sm text-green-600 flex items-center gap-1 mt-1">
                        <Activity className="h-3 w-3" />
                        {abast.consumo_km_l.toFixed(2)} km/l
                      </p>
                      <p className="text-xs text-slate-500">
                        {abast.km_desde_ultimo?.toFixed(0)} km rodados
                      </p>
                    </>
                  )}
                </div>

                {/* Valor Total */}
                <div className="text-right">
                  <p className="text-xs text-slate-500 mb-1">Valor Total</p>
                  <p className="text-2xl font-bold text-blue-600">
                    R$ {abast.valor_total.toFixed(2)}
                  </p>
                  {abast.custo_por_km && (
                    <p className="text-xs text-slate-600 mt-1">
                      R$ {abast.custo_por_km.toFixed(2)}/km
                    </p>
                  )}
                  {abast.posto_nome && (
                    <p className="text-xs text-slate-500 mt-1">{abast.posto_nome}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {abastecimentos.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Fuel className="h-16 w-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">Nenhum abastecimento registrado</p>
          </CardContent>
        </Card>
      )}

      {/* Dialog de Registro */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Abastecimento</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="veiculo_id">Veículo *</Label>
                <select
                  id="veiculo_id"
                  value={formData.veiculo_id}
                  onChange={(e) => setFormData({...formData, veiculo_id: e.target.value})}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="">Selecione o veículo</option>
                  {veiculos.map(v => (
                    <option key={v.id} value={v.id}>{v.placa} - {v.modelo}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <Label htmlFor="data_hora">Data e Hora *</Label>
                <Input
                  id="data_hora"
                  type="datetime-local"
                  value={formData.data_hora}
                  onChange={(e) => setFormData({...formData, data_hora: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="posto_nome">Posto</Label>
                <Input
                  id="posto_nome"
                  value={formData.posto_nome}
                  onChange={(e) => setFormData({...formData, posto_nome: e.target.value})}
                  placeholder="Shell, Petrobras..."
                />
              </div>
              
              <div>
                <Label htmlFor="cidade">Cidade *</Label>
                <Input
                  id="cidade"
                  value={formData.cidade}
                  onChange={(e) => setFormData({...formData, cidade: e.target.value})}
                  placeholder="São Paulo"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="uf">UF *</Label>
                <Input
                  id="uf"
                  value={formData.uf}
                  onChange={(e) => setFormData({...formData, uf: e.target.value.toUpperCase()})}
                  placeholder="SP"
                  maxLength={2}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tipo_combustivel">Tipo de Combustível *</Label>
                <select
                  id="tipo_combustivel"
                  value={formData.tipo_combustivel}
                  onChange={(e) => setFormData({...formData, tipo_combustivel: e.target.value})}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="gasolina">Gasolina</option>
                  <option value="etanol">Etanol</option>
                  <option value="diesel">Diesel</option>
                  <option value="gnv">GNV</option>
                </select>
              </div>
              
              <div>
                <Label htmlFor="km_odometro">KM do Odômetro *</Label>
                <Input
                  id="km_odometro"
                  type="number"
                  step="0.1"
                  value={formData.km_odometro}
                  onChange={(e) => setFormData({...formData, km_odometro: e.target.value})}
                  placeholder="12345"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="quantidade_litros">Litros *</Label>
                <Input
                  id="quantidade_litros"
                  type="number"
                  step="0.01"
                  value={formData.quantidade_litros}
                  onChange={(e) => {
                    setFormData({...formData, quantidade_litros: e.target.value});
                    calcularValorTotal(e.target.value, formData.valor_por_litro);
                  }}
                  placeholder="45.5"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="valor_por_litro">R$ / Litro *</Label>
                <Input
                  id="valor_por_litro"
                  type="number"
                  step="0.01"
                  value={formData.valor_por_litro}
                  onChange={(e) => {
                    setFormData({...formData, valor_por_litro: e.target.value});
                    calcularValorTotal(formData.quantidade_litros, e.target.value);
                  }}
                  placeholder="5.49"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="valor_total">Valor Total *</Label>
                <Input
                  id="valor_total"
                  type="number"
                  step="0.01"
                  value={formData.valor_total}
                  onChange={(e) => setFormData({...formData, valor_total: e.target.value})}
                  placeholder="249.95"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="forma_pagamento">Forma de Pagamento *</Label>
                <select
                  id="forma_pagamento"
                  value={formData.forma_pagamento}
                  onChange={(e) => setFormData({...formData, forma_pagamento: e.target.value})}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="cartao_frota">Cartão Frota</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="reembolso">Reembolso</option>
                  <option value="credito_empresa">Crédito Empresa</option>
                  <option value="debito_empresa">Débito Empresa</option>
                </select>
              </div>
              
              <div className="flex items-center pt-6">
                <input
                  type="checkbox"
                  id="tanque_completo"
                  checked={formData.tanque_completo}
                  onChange={(e) => setFormData({...formData, tanque_completo: e.target.checked})}
                  className="mr-2"
                />
                <Label htmlFor="tanque_completo">Tanque completo?</Label>
              </div>
            </div>
            
            <div className="flex gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setDialogAberto(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                Registrar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Abastecimentos;
