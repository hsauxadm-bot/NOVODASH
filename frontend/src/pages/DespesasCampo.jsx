import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Receipt, Check, X } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const statusColors = {
  pendente: 'bg-yellow-100 text-yellow-800',
  aprovada: 'bg-green-100 text-green-800',
  rejeitada: 'bg-red-100 text-red-800'
};

const DespesasCampo = ({ user }) => {
  const [despesas, setDespesas] = useState([]);
  const [ordens, setOrdens] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    os_id: '',
    tipo: 'alimentacao',
    valor: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    forma_pagamento: 'Dinheiro'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [despesasRes, ordensRes] = await Promise.all([
        axios.get(`${API}/despesas-campo`),
        user.role === 'tecnico' ? axios.get(`${API}/os`) : Promise.resolve({ data: [] })
      ]);
      
      setDespesas(despesasRes.data);
      setOrdens(ordensRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar despesas');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDespesa = async (e) => {
    e.preventDefault();
    
    try {
      const despesaData = {
        os_id: formData.os_id || null,
        tipo: formData.tipo,
        valor: parseFloat(formData.valor),
        descricao: formData.descricao,
        data: new Date(formData.data).toISOString(),
        forma_pagamento: formData.forma_pagamento
      };

      await axios.post(`${API}/despesas-campo`, despesaData);
      
      toast.success('Despesa lançada com sucesso!');
      setDialogOpen(false);
      setFormData({
        os_id: '',
        tipo: 'alimentacao',
        valor: '',
        descricao: '',
        data: new Date().toISOString().split('T')[0],
        forma_pagamento: 'Dinheiro'
      });
      
      fetchData();
    } catch (error) {
      console.error('Error creating despesa:', error);
      toast.error('Erro ao lançar despesa');
    }
  };

  const handleAprovar = async (despesaId, status) => {
    try {
      await axios.patch(`${API}/despesas-campo/${despesaId}/aprovar`, { status });
      toast.success(`Despesa ${status === 'aprovada' ? 'aprovada' : 'rejeitada'}!`);
      fetchData();
    } catch (error) {
      console.error('Error approving despesa:', error);
      toast.error('Erro ao processar despesa');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getTipoLabel = (tipo) => {
    const labels = {
      alimentacao: 'Alimentação',
      hospedagem: 'Hospedagem',
      combustivel: 'Combustível',
      pedagio: 'Pedágio',
      outros: 'Outros'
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
          <h1 className="text-3xl font-bold text-slate-900" data-testid="despesas-page-title">Despesas em Campo</h1>
          <p className="text-slate-600 mt-1">Gerencie despesas de campo</p>
        </div>
        
        {user.role === 'tecnico' && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700" data-testid="add-despesa-button">
                <Plus className="mr-2 h-4 w-4" />
                Lançar Despesa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Lançar Nova Despesa</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateDespesa} className="space-y-4">
                <div>
                  <Label htmlFor="tipo">Tipo de Despesa</Label>
                  <Select value={formData.tipo} onValueChange={(value) => setFormData({...formData, tipo: value})} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="alimentacao">Alimentação</SelectItem>
                      <SelectItem value="hospedagem">Hospedagem</SelectItem>
                      <SelectItem value="combustivel">Combustível</SelectItem>
                      <SelectItem value="pedagio">Pedágio</SelectItem>
                      <SelectItem value="outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="valor">Valor</Label>
                    <Input
                      id="valor"
                      type="number"
                      step="0.01"
                      value={formData.valor}
                      onChange={(e) => setFormData({...formData, valor: e.target.value})}
                      placeholder="0,00"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="data">Data</Label>
                    <Input
                      id="data"
                      type="date"
                      value={formData.data}
                      onChange={(e) => setFormData({...formData, data: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="forma_pagamento">Forma de Pagamento</Label>
                  <Select value={formData.forma_pagamento} onValueChange={(value) => setFormData({...formData, forma_pagamento: value})} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                      <SelectItem value="Pix">Pix</SelectItem>
                      <SelectItem value="Cartão">Cartão</SelectItem>
                      <SelectItem value="Boleto">Boleto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="os_id">OS Relacionada (opcional)</Label>
                  <Select value={formData.os_id} onValueChange={(value) => setFormData({...formData, os_id: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma OS" />
                    </SelectTrigger>
                    <SelectContent>
                      {ordens.map(os => (
                        <SelectItem key={os.id} value={os.id}>
                          {os.cliente_nome} - {os.tipo_servico}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="descricao">Descrição</Label>
                  <Textarea
                    id="descricao"
                    value={formData.descricao}
                    onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                    placeholder="Descreva a despesa..."
                    rows={3}
                    required
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    Lançar Despesa
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-slate-600">Total Pendente</div>
            <div className="text-2xl font-bold text-yellow-600">
              {formatCurrency(despesas.filter(d => d.status === 'pendente').reduce((sum, d) => sum + d.valor, 0))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-slate-600">Total Aprovado</div>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(despesas.filter(d => d.status === 'aprovada').reduce((sum, d) => sum + d.valor, 0))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-slate-600">Total Rejeitado</div>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(despesas.filter(d => d.status === 'rejeitada').reduce((sum, d) => sum + d.valor, 0))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Despesas List */}
      <div className="grid grid-cols-1 gap-4">
        {despesas.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-slate-500">
              <p>Nenhuma despesa lançada</p>
            </CardContent>
          </Card>
        ) : (
          despesas.map((despesa) => (
            <Card key={despesa.id} data-testid={`despesa-card-${despesa.id}`}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <Receipt className="h-5 w-5 text-slate-400" />
                      <h3 className="text-lg font-semibold text-slate-900">{getTipoLabel(despesa.tipo)}</h3>
                      <Badge className={statusColors[despesa.status]}>
                        {despesa.status}
                      </Badge>
                    </div>
                    
                    <div className="space-y-1 text-sm text-slate-600">
                      <p><span className="font-medium">Técnico:</span> {despesa.tecnico_nome}</p>
                      <p><span className="font-medium">Valor:</span> <span className="text-lg font-semibold text-slate-900">{formatCurrency(despesa.valor)}</span></p>
                      <p><span className="font-medium">Data:</span> {new Date(despesa.data).toLocaleDateString('pt-BR')}</p>
                      <p><span className="font-medium">Forma de Pagamento:</span> {despesa.forma_pagamento}</p>
                      <p className="text-slate-700 mt-2">{despesa.descricao}</p>
                    </div>
                  </div>
                  
                  {['admin', 'financeiro'].includes(user.role) && despesa.status === 'pendente' && (
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 hover:text-green-700"
                        onClick={() => handleAprovar(despesa.id, 'aprovada')}
                        data-testid={`approve-button-${despesa.id}`}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleAprovar(despesa.id, 'rejeitada')}
                        data-testid={`reject-button-${despesa.id}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default DespesasCampo;
