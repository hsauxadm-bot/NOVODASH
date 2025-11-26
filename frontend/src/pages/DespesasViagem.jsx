import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DollarSign, Plus, AlertTriangle, Camera, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const DespesasViagem = ({ user }) => {
  const [despesas, setDespesas] = useState([]);
  const [jornadaAtiva, setJornadaAtiva] = useState(null);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [localizacao, setLocalizacao] = useState(null);
  
  const [formData, setFormData] = useState({
    tipo: 'alimentacao',
    valor: '',
    descricao: '',
    // Campos específicos para combustível
    km_odometro: '',
    valor_por_litro: '',
    litros_abastecidos: ''
  });

  useEffect(() => {
    carregarDados();
    obterLocalizacao();
  }, []);

  const carregarDados = async () => {
    try {
      const [configRes, jornadasRes] = await Promise.all([
        axios.get(`${API_URL}/api/configuracao-frota`),
        axios.get(`${API_URL}/api/jornadas?ativa=true`)
      ]);
      
      setConfig(configRes.data);
      
      const minhaJornada = jornadasRes.data.find(j => j.motorista_id === user.id);
      setJornadaAtiva(minhaJornada || null);
      
      if (minhaJornada) {
        const despesasRes = await axios.get(`${API_URL}/api/despesas-viagem?jornada_id=${minhaJornada.id}`);
        setDespesas(despesasRes.data);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const obterLocalizacao = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocalizacao({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Erro ao obter localização:', error);
        }
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!jornadaAtiva) {
      toast.error('Você precisa ter uma jornada ativa');
      return;
    }

    const despesa = {
      jornada_id: jornadaAtiva.id,
      veiculo_id: jornadaAtiva.veiculo_id,
      motorista_id: user.id,
      motorista_nome: user.name,
      tipo: formData.tipo,
      valor: parseFloat(formData.valor),
      descricao: formData.descricao,
      latitude: localizacao?.latitude,
      longitude: localizacao?.longitude
    };

    // Campos específicos para combustível
    if (formData.tipo === 'combustivel') {
      if (!formData.km_odometro || !formData.valor_por_litro || !formData.litros_abastecidos) {
        toast.error('Preencha todos os campos de combustível');
        return;
      }
      despesa.km_odometro = parseFloat(formData.km_odometro);
      despesa.valor_por_litro = parseFloat(formData.valor_por_litro);
      despesa.litros_abastecidos = parseFloat(formData.litros_abastecidos);
    }

    try {
      const response = await axios.post(`${API_URL}/api/despesas-viagem`, despesa);
      
      if (response.data.alerta) {
        toast.warning(`Despesa registrada! ATENÇÃO: Valor está ${response.data.despesa.percentual_extrapolacao.toFixed(1)}% acima do limite`, {
          duration: 5000
        });
      } else {
        toast.success('Despesa registrada com sucesso!');
      }
      
      setDialogAberto(false);
      setFormData({
        tipo: 'alimentacao',
        valor: '',
        descricao: '',
        km_odometro: '',
        valor_por_litro: '',
        litros_abastecidos: ''
      });
      carregarDados();
    } catch (error) {
      console.error('Erro ao registrar despesa:', error);
      toast.error(error.response?.data?.detail || 'Erro ao registrar despesa');
    }
  };

  const getTipoBadge = (tipo) => {
    const badges = {
      alimentacao: <Badge className="bg-green-500">Alimentação</Badge>,
      hospedagem: <Badge className="bg-blue-500">Hospedagem</Badge>,
      combustivel: <Badge className="bg-orange-500">Combustível</Badge>
    };
    return badges[tipo] || <Badge>{tipo}</Badge>;
  };

  const formatarData = (dataISO) => {
    const data = new Date(dataISO);
    return data.toLocaleString('pt-BR');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  if (!jornadaAtiva) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <AlertTriangle className="h-16 w-16 mx-auto mb-4 text-yellow-500" />
              <h2 className="text-2xl font-bold mb-2">Nenhuma Jornada Ativa</h2>
              <p className="text-slate-600 mb-4">
                Você precisa iniciar uma jornada para registrar despesas de viagem
              </p>
              <Button onClick={() => window.location.href = '/jornadas'}>
                Ir para Jornadas
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalDespesas = despesas.reduce((sum, d) => sum + d.valor, 0);
  const despesasAlimentacao = despesas.filter(d => d.tipo === 'alimentacao');
  const despesasHospedagem = despesas.filter(d => d.tipo === 'hospedagem');
  const despesasCombustivel = despesas.filter(d => d.tipo === 'combustivel');

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Despesas de Viagem</h1>
          <p className="text-slate-600">Jornada: {jornadaAtiva.veiculo_placa}</p>
        </div>
        <Button onClick={() => setDialogAberto(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Despesa
        </Button>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Total Gasto</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">R$ {totalDespesas.toFixed(2)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Alimentação</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {despesasAlimentacao.reduce((s, d) => s + d.valor, 0).toFixed(2)}</div>
            <div className="text-xs text-slate-500">{despesasAlimentacao.length} despesa(s)</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Hospedagem</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {despesasHospedagem.reduce((s, d) => s + d.valor, 0).toFixed(2)}</div>
            <div className="text-xs text-slate-500">{despesasHospedagem.length} despesa(s)</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Combustível</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {despesasCombustivel.reduce((s, d) => s + d.valor, 0).toFixed(2)}</div>
            <div className="text-xs text-slate-500">{despesasCombustivel.length} abastecimento(s)</div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Despesas */}
      <Card>
        <CardHeader>
          <CardTitle>Despesas Registradas</CardTitle>
        </CardHeader>
        <CardContent>
          {despesas.length === 0 ? (
            <p className="text-center text-slate-500 py-8">Nenhuma despesa registrada nesta jornada</p>
          ) : (
            <div className="space-y-3">
              {despesas.map(despesa => (
                <div key={despesa.id} className={`p-4 rounded border ${despesa.alerta_extrapolacao ? 'border-red-500 bg-red-50' : 'border-slate-200'}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getTipoBadge(despesa.tipo)}
                        {despesa.alerta_extrapolacao && (
                          <Badge variant="destructive" className="flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            +{despesa.percentual_extrapolacao.toFixed(1)}% acima do limite
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-slate-600 mb-1">{despesa.descricao}</div>
                      <div className="text-xs text-slate-500">{formatarData(despesa.data)}</div>
                      
                      {despesa.tipo === 'combustivel' && (
                        <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <span className="text-slate-600">KM: </span>
                            <span className="font-semibold">{despesa.km_odometro?.toLocaleString('pt-BR')}</span>
                          </div>
                          <div>
                            <span className="text-slate-600">Litros: </span>
                            <span className="font-semibold">{despesa.litros_abastecidos?.toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-slate-600">R$/L: </span>
                            <span className="font-semibold">R$ {despesa.valor_por_litro?.toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                      
                      {despesa.local && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3" />
                          {despesa.local}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-slate-900">R$ {despesa.valor.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Nova Despesa */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Despesa de Viagem</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="tipo">Tipo de Despesa *</Label>
              <select
                id="tipo"
                value={formData.tipo}
                onChange={(e) => setFormData({...formData, tipo: e.target.value})}
                className="w-full p-2 border rounded"
                required
              >
                <option value="alimentacao">Alimentação</option>
                <option value="hospedagem">Hospedagem</option>
                <option value="combustivel">Combustível</option>
              </select>
              {config && (
                <p className="text-xs text-slate-500 mt-1">
                  {formData.tipo === 'alimentacao' && `Limite: R$ ${config.limite_alimentacao.toFixed(2)}`}
                  {formData.tipo === 'hospedagem' && `Limite: R$ ${config.limite_hospedagem.toFixed(2)}`}
                  {formData.tipo === 'combustivel' && `km/L esperado: ${config.km_por_litro_esperado.toFixed(1)}`}
                </p>
              )}
            </div>
            
            {formData.tipo === 'combustivel' ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="km_odometro">KM Odômetro *</Label>
                    <Input
                      id="km_odometro"
                      type="number"
                      step="0.01"
                      value={formData.km_odometro}
                      onChange={(e) => setFormData({...formData, km_odometro: e.target.value})}
                      required
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="litros">Litros *</Label>
                    <Input
                      id="litros"
                      type="number"
                      step="0.01"
                      value={formData.litros_abastecidos}
                      onChange={(e) => {
                        const litros = e.target.value;
                        const valorPorLitro = formData.valor_por_litro;
                        setFormData({
                          ...formData,
                          litros_abastecidos: litros,
                          valor: valorPorLitro && litros ? (parseFloat(valorPorLitro) * parseFloat(litros)).toFixed(2) : ''
                        });
                      }}
                      required
                      placeholder="0.00"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="valor_por_litro">R$ por Litro *</Label>
                    <Input
                      id="valor_por_litro"
                      type="number"
                      step="0.01"
                      value={formData.valor_por_litro}
                      onChange={(e) => {
                        const valorPorLitro = e.target.value;
                        const litros = formData.litros_abastecidos;
                        setFormData({
                          ...formData,
                          valor_por_litro: valorPorLitro,
                          valor: valorPorLitro && litros ? (parseFloat(valorPorLitro) * parseFloat(litros)).toFixed(2) : ''
                        });
                      }}
                      required
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="valor">Valor Total *</Label>
                    <Input
                      id="valor"
                      type="number"
                      step="0.01"
                      value={formData.valor}
                      onChange={(e) => setFormData({...formData, valor: e.target.value})}
                      required
                      placeholder="0.00"
                      disabled
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <Label htmlFor="valor">Valor (R$) *</Label>
                <Input
                  id="valor"
                  type="number"
                  step="0.01"
                  value={formData.valor}
                  onChange={(e) => setFormData({...formData, valor: e.target.value})}
                  required
                  placeholder="0.00"
                />
              </div>
            )}
            
            <div>
              <Label htmlFor="descricao">Descrição *</Label>
              <textarea
                id="descricao"
                value={formData.descricao}
                onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                className="w-full p-2 border rounded"
                rows="3"
                required
                placeholder="Descreva a despesa..."
              />
            </div>
            
            {localizacao && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <MapPin className="h-4 w-4" />
                Localização capturada
              </div>
            )}
            
            <div className="p-3 bg-blue-50 rounded text-sm text-blue-700">
              📷 Não esqueça de tirar foto do comprovante!
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogAberto(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                Registrar Despesa
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DespesasViagem;
