import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Route, MapPin, Calendar, Plus, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Viagens = ({ user }) => {
  const [viagens, setViagens] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    origem: '',
    destino: '',
    data_saida: '',
    km_inicial: '',
    motorista_nome: user?.name || '',
    proposito: ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [viagensRes, veicRes] = await Promise.all([
        axios.get(`${API}/viagens`),
        axios.get(`${API}/veiculos`)
      ]);
      setViagens(viagensRes.data || []);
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
        km_inicial: parseFloat(formData.km_inicial)
      };
      
      await axios.post(`${API}/viagens`, payload);
      toast.success('Viagem iniciada!');
      setDialogOpen(false);
      resetForm();
      carregarDados();
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error.response?.data?.detail || 'Erro ao iniciar viagem');
    }
  };

  const handleFinalizarViagem = async (viagemId) => {
    try {
      const kmFinal = prompt('Digite a quilometragem final:');
      if (!kmFinal) return;
      
      await axios.patch(`${API}/viagens/${viagemId}/finalizar`, {
        km_final: parseFloat(kmFinal)
      });
      toast.success('Viagem finalizada!');
      carregarDados();
    } catch (error) {
      toast.error('Erro ao finalizar viagem');
    }
  };

  const resetForm = () => {
    setFormData({
      veiculo_id: '',
      origem: '',
      destino: '',
      data_saida: '',
      km_inicial: '',
      motorista_nome: user?.name || '',
      proposito: ''
    });
  };

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const stats = {
    total: viagens.length,
    em_andamento: viagens.filter(v => !v.finalizada).length,
    finalizadas: viagens.filter(v => v.finalizada).length,
    km_total: viagens.filter(v => v.km_rodados).reduce((sum, v) => sum + v.km_rodados, 0)
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Viagens</h1>
          <p className="text-slate-600">Rastreamento de viagens e deslocamentos</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Iniciar Viagem
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Iniciar Nova Viagem</DialogTitle>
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
                  <Label>Data/Hora Saída *</Label>
                  <Input 
                    type="datetime-local"
                    value={formData.data_saida}
                    onChange={(e) => setFormData({...formData, data_saida: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Origem *</Label>
                  <Input 
                    placeholder="Cidade/Local de origem"
                    value={formData.origem}
                    onChange={(e) => setFormData({...formData, origem: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label>Destino *</Label>
                  <Input 
                    placeholder="Cidade/Local de destino"
                    value={formData.destino}
                    onChange={(e) => setFormData({...formData, destino: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>KM Inicial *</Label>
                  <Input 
                    type="number"
                    placeholder="Quilometragem inicial"
                    value={formData.km_inicial}
                    onChange={(e) => setFormData({...formData, km_inicial: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label>Motorista</Label>
                  <Input 
                    placeholder="Nome do motorista"
                    value={formData.motorista_nome}
                    onChange={(e) => setFormData({...formData, motorista_nome: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <Label>Propósito da Viagem</Label>
                <Textarea 
                  placeholder="Descreva o motivo da viagem..."
                  value={formData.proposito}
                  onChange={(e) => setFormData({...formData, proposito: e.target.value})}
                  rows={3}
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
                  Iniciar Viagem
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
              <p className="text-sm text-slate-600">Total de Viagens</p>
              <p className="text-3xl font-bold text-slate-900">{stats.total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">Em Andamento</p>
              <p className="text-3xl font-bold text-blue-600">{stats.em_andamento}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">Finalizadas</p>
              <p className="text-3xl font-bold text-green-600">{stats.finalizadas}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-slate-600">KM Rodados (Total)</p>
              <p className="text-3xl font-bold text-purple-600">{stats.km_total.toFixed(0)}</p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Histórico de Viagens</CardTitle></CardHeader>
        <CardContent>
          {loading ? <div>Carregando...</div> : viagens.length === 0 ? <div className="text-center py-8 text-slate-500">Nenhuma viagem registrada</div> : (
            <div className="space-y-3">
              {viagens.map((viagem) => (
                <Card key={viagem.id} className="bg-slate-50">
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Route className="w-4 h-4 text-blue-600" />
                          <span className="font-semibold">{viagem.veiculo_placa}</span>
                          {viagem.finalizada ? <Badge className="bg-green-500">Finalizada</Badge> : <Badge className="bg-blue-500">Em Andamento</Badge>}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <MapPin className="w-4 h-4" />
                          <span>{viagem.origem} → {viagem.destino}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Calendar className="w-4 h-4" />
                          <span>Saída: {formatDate(viagem.data_saida)}</span>
                        </div>
                        {viagem.data_chegada && <div className="text-sm text-slate-600 ml-6">Chegada: {formatDate(viagem.data_chegada)}</div>}
                      </div>
                      <div className="text-right space-y-2">
                        {viagem.km_rodados && (
                          <div>
                            <p className="text-sm text-slate-600">KM Rodados</p>
                            <p className="text-xl font-bold">{viagem.km_rodados.toFixed(0)} km</p>
                          </div>
                        )}
                        {!viagem.finalizada && (
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => handleFinalizarViagem(viagem.id)}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Finalizar
                          </Button>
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

export default Viagens;