import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, Plus, CheckCircle, Upload, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Multas = ({ user }) => {
  const [multas, setMultas] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [dialogPagamento, setDialogPagamento] = useState(false);
  const [multaSelecionada, setMultaSelecionada] = useState(null);
  const [comprovante, setComprovante] = useState(null);
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    motorista_id: '',
    data_infracao: '',
    local: '',
    descricao_infracao: '',
    valor: '',
    pontos_cnh: '',
    data_vencimento: ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [multasRes, veiculosRes, funcionariosRes] = await Promise.all([
        axios.get(`${API_URL}/api/multas`),
        axios.get(`${API_URL}/api/veiculos`),
        axios.get(`${API_URL}/api/funcionarios`)
      ]);
      
      setMultas(multasRes.data);
      setVeiculos(veiculosRes.data);
      setFuncionarios(funcionariosRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar multas');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const veiculo = veiculos.find(v => v.id === formData.veiculo_id);
    const motorista = funcionarios.find(f => f.id === formData.motorista_id);
    
    if (!veiculo || !motorista) {
      toast.error('Selecione veículo e motorista válidos');
      return;
    }

    const multa = {
      veiculo_id: veiculo.id,
      veiculo_placa: veiculo.placa,
      motorista_id: motorista.id,
      motorista_nome: motorista.nome,
      data_infracao: formData.data_infracao,
      local: formData.local,
      descricao_infracao: formData.descricao_infracao,
      valor: parseFloat(formData.valor),
      pontos_cnh: formData.pontos_cnh ? parseInt(formData.pontos_cnh) : null,
      data_vencimento: formData.data_vencimento || null
    };

    try {
      await axios.post(`${API_URL}/api/multas`, multa);
      toast.success('Multa registrada com sucesso!');
      setDialogAberto(false);
      setFormData({
        veiculo_id: '',
        motorista_id: '',
        data_infracao: '',
        local: '',
        descricao_infracao: '',
        valor: '',
        pontos_cnh: '',
        data_vencimento: ''
      });
      carregarDados();
    } catch (error) {
      console.error('Erro ao registrar multa:', error);
      toast.error(error.response?.data?.detail || 'Erro ao registrar multa');
    }
  };

  const handlePagarMulta = async (e) => {
    e.preventDefault();
    
    if (!comprovante) {
      toast.error('Anexe o comprovante de pagamento');
      return;
    }

    // Simular upload de arquivo (em produção, usar serviço de storage)
    const comprovanteUrl = `comprovante_multa_${multaSelecionada.id}_${Date.now()}.pdf`;
    
    try {
      await axios.put(`${API_URL}/api/multas/${multaSelecionada.id}/pagar`, {
        comprovante_url: comprovanteUrl
      });
      
      toast.success('Multa marcada como paga!');
      setDialogPagamento(false);
      setMultaSelecionada(null);
      setComprovante(null);
      carregarDados();
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
      toast.error(error.response?.data?.detail || 'Erro ao registrar pagamento');
    }
  };

  const formatarData = (dataISO) => {
    if (!dataISO) return '-';
    const data = new Date(dataISO);
    return data.toLocaleDateString('pt-BR');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  const multasPendentes = multas.filter(m => !m.paga);
  const multasPagas = multas.filter(m => m.paga);
  const totalPendente = multasPendentes.reduce((sum, m) => sum + m.valor, 0);
  const totalPago = multasPagas.reduce((sum, m) => sum + m.valor, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900">Gestão de Multas</h1>
        {['admin', 'supervisor'].includes(user?.role) && (
          <Button onClick={() => setDialogAberto(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Registrar Multa
          </Button>
        )}
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Total de Multas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{multas.length}</div>
            <div className="text-xs text-slate-500 mt-1">
              {multasPendentes.length} pendente(s) | {multasPagas.length} paga(s)
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Valor Pendente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">R$ {totalPendente.toFixed(2)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Valor Pago</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">R$ {totalPago.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Multas Pendentes */}
      {multasPendentes.length > 0 && (
        <Card className="border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center text-red-700">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Multas Pendentes ({multasPendentes.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {multasPendentes.map(multa => (
                <div key={multa.id} className="p-4 rounded border border-red-300 bg-red-50">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold text-lg">{multa.veiculo_placa}</h3>
                        <Badge variant="destructive">Pendente</Badge>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="text-slate-600">Infração: </span>
                          <span className="font-semibold">{multa.descricao_infracao}</span>
                        </div>
                        <div>
                          <span className="text-slate-600">Data: </span>
                          <span>{formatarData(multa.data_infracao)}</span>
                        </div>
                        <div>
                          <span className="text-slate-600">Local: </span>
                          <span>{multa.local}</span>
                        </div>
                        <div>
                          <span className="text-slate-600">Motorista: </span>
                          <span className="font-semibold">{multa.motorista_nome}</span>
                        </div>
                        {multa.pontos_cnh && (
                          <div className="text-red-600 font-semibold">
                            ⚠️ {multa.pontos_cnh} pontos na CNH
                          </div>
                        )}
                        {multa.data_vencimento && (
                          <div>
                            <span className="text-slate-600">Vencimento: </span>
                            <span className="font-semibold">{formatarData(multa.data_vencimento)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-red-600 mb-3">R$ {multa.valor.toFixed(2)}</div>
                      {['admin', 'supervisor', 'financeiro'].includes(user?.role) && (
                        <Button 
                          size="sm"
                          onClick={() => {
                            setMultaSelecionada(multa);
                            setDialogPagamento(true);
                          }}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Registrar Pagamento
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Multas Pagas */}
      {multasPagas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
              Multas Pagas ({multasPagas.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {multasPagas.map(multa => (
                <div key={multa.id} className="p-4 rounded border border-slate-200">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-bold">{multa.veiculo_placa}</h3>
                        <Badge className="bg-green-500">Paga</Badge>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div>
                          <span className="text-slate-600">Infração: </span>
                          <span>{multa.descricao_infracao}</span>
                        </div>
                        <div>
                          <span className="text-slate-600">Data: </span>
                          <span>{formatarData(multa.data_infracao)}</span>
                        </div>
                        <div>
                          <span className="text-slate-600">Motorista: </span>
                          <span>{multa.motorista_nome}</span>
                        </div>
                        {multa.comprovante_pagamento_url && (
                          <div className="flex items-center gap-1 text-green-600">
                            <FileText className="h-3 w-3" />
                            <span className="text-xs">Comprovante anexado</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-slate-900">R$ {multa.valor.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog Registrar Multa */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Nova Multa</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="veiculo">Veículo *</Label>
              <select
                id="veiculo"
                value={formData.veiculo_id}
                onChange={(e) => setFormData({...formData, veiculo_id: e.target.value})}
                className="w-full p-2 border rounded"
                required
              >
                <option value="">Selecione...</option>
                {veiculos.map(v => (
                  <option key={v.id} value={v.id}>{v.placa} - {v.modelo}</option>
                ))}
              </select>
            </div>
            
            <div>
              <Label htmlFor="motorista">Motorista *</Label>
              <select
                id="motorista"
                value={formData.motorista_id}
                onChange={(e) => setFormData({...formData, motorista_id: e.target.value})}
                className="w-full p-2 border rounded"
                required
              >
                <option value="">Selecione...</option>
                {funcionarios.map(f => (
                  <option key={f.id} value={f.id}>{f.nome}</option>
                ))}
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="data_infracao">Data da Infração *</Label>
                <Input
                  id="data_infracao"
                  type="date"
                  value={formData.data_infracao}
                  onChange={(e) => setFormData({...formData, data_infracao: e.target.value})}
                  required
                />
              </div>
              <div>
                <Label htmlFor="data_vencimento">Data Vencimento</Label>
                <Input
                  id="data_vencimento"
                  type="date"
                  value={formData.data_vencimento}
                  onChange={(e) => setFormData({...formData, data_vencimento: e.target.value})}
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="local">Local *</Label>
              <Input
                id="local"
                value={formData.local}
                onChange={(e) => setFormData({...formData, local: e.target.value})}
                placeholder="Av. Principal, 1000"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="descricao">Descrição da Infração *</Label>
              <textarea
                id="descricao"
                value={formData.descricao_infracao}
                onChange={(e) => setFormData({...formData, descricao_infracao: e.target.value})}
                className="w-full p-2 border rounded"
                rows="3"
                required
                placeholder="Ex: Excesso de velocidade"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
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
              <div>
                <Label htmlFor="pontos">Pontos CNH</Label>
                <Input
                  id="pontos"
                  type="number"
                  value={formData.pontos_cnh}
                  onChange={(e) => setFormData({...formData, pontos_cnh: e.target.value})}
                  placeholder="0"
                />
              </div>
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogAberto(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                Registrar Multa
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Registrar Pagamento */}
      <Dialog open={dialogPagamento} onOpenChange={setDialogPagamento}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Pagamento da Multa</DialogTitle>
          </DialogHeader>
          
          {multaSelecionada && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded">
                <div className="font-bold text-lg">{multaSelecionada.veiculo_placa}</div>
                <div className="text-sm text-slate-600">{multaSelecionada.descricao_infracao}</div>
                <div className="text-2xl font-bold text-red-600 mt-2">R$ {multaSelecionada.valor.toFixed(2)}</div>
              </div>
              
              <form onSubmit={handlePagarMulta} className="space-y-4">
                <div>
                  <Label htmlFor="comprovante">Comprovante de Pagamento *</Label>
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      id="comprovante"
                      type="file"
                      onChange={(e) => setComprovante(e.target.files[0])}
                      accept="image/*,application/pdf"
                      required
                    />
                    {comprovante && (
                      <FileText className="h-5 w-5 text-green-600" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Anexe PDF ou imagem do comprovante de pagamento
                  </p>
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => {
                    setDialogPagamento(false);
                    setComprovante(null);
                  }} className="flex-1">
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1 bg-green-600 hover:bg-green-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Confirmar Pagamento
                  </Button>
                </div>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Multas;
