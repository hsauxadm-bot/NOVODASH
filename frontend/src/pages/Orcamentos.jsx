import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, FileCheck, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const statusColors = {
  enviado: 'bg-blue-100 text-blue-800',
  aprovado: 'bg-green-100 text-green-800',
  rejeitado: 'bg-red-100 text-red-800'
};

const Orcamentos = () => {
  const [orcamentos, setOrcamentos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    cliente_id: '',
    tipo_servico: 'instalacao',
    descricao: '',
    valor_mao_obra: '',
    valor_materiais: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [orcamentosRes, clientesRes] = await Promise.all([
        axios.get(`${API}/orcamentos`),
        axios.get(`${API}/clientes`)
      ]);
      
      setOrcamentos(orcamentosRes.data);
      setClientes(clientesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrcamento = async (e) => {
    e.preventDefault();
    
    try {
      const cliente = clientes.find(c => c.id === formData.cliente_id);
      if (!cliente) {
        toast.error('Cliente não encontrado');
        return;
      }

      const valorMaoObra = parseFloat(formData.valor_mao_obra);
      const valorMateriais = parseFloat(formData.valor_materiais);
      const valorTotal = valorMaoObra + valorMateriais;

      const orcamentoData = {
        cliente_id: cliente.id,
        cliente_nome: cliente.nome,
        tipo_servico: formData.tipo_servico,
        descricao: formData.descricao,
        valor_mao_obra: valorMaoObra,
        valor_materiais: valorMateriais,
        valor_total: valorTotal,
        status: 'enviado'
      };

      await axios.post(`${API}/orcamentos`, orcamentoData);
      
      toast.success('Orçamento criado com sucesso!');
      setDialogOpen(false);
      setFormData({
        cliente_id: '',
        tipo_servico: 'instalacao',
        descricao: '',
        valor_mao_obra: '',
        valor_materiais: ''
      });
      
      fetchData();
    } catch (error) {
      console.error('Error creating orcamento:', error);
      toast.error('Erro ao criar orçamento');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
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
          <h1 className="text-3xl font-bold text-slate-900" data-testid="orcamentos-page-title">Orçamentos</h1>
          <p className="text-slate-600 mt-1">Gerencie orçamentos de serviços</p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700" data-testid="add-orcamento-button">
              <Plus className="mr-2 h-4 w-4" />
              Novo Orçamento
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Criar Novo Orçamento</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateOrcamento} className="space-y-4">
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
                <Label htmlFor="descricao">Descrição do Serviço</Label>
                <Textarea
                  id="descricao"
                  value={formData.descricao}
                  onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                  placeholder="Descreva o serviço orçado..."
                  rows={3}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="valor_mao_obra">Mão de Obra (R$)</Label>
                  <Input
                    id="valor_mao_obra"
                    type="number"
                    step="0.01"
                    value={formData.valor_mao_obra}
                    onChange={(e) => setFormData({...formData, valor_mao_obra: e.target.value})}
                    placeholder="0,00"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="valor_materiais">Materiais (R$)</Label>
                  <Input
                    id="valor_materiais"
                    type="number"
                    step="0.01"
                    value={formData.valor_materiais}
                    onChange={(e) => setFormData({...formData, valor_materiais: e.target.value})}
                    placeholder="0,00"
                    required
                  />
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-blue-900">Valor Total</span>
                  <span className="text-2xl font-bold text-blue-900">
                    {formatCurrency(
                      (parseFloat(formData.valor_mao_obra) || 0) + 
                      (parseFloat(formData.valor_materiais) || 0)
                    )}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  Criar Orçamento
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Orcamentos Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orcamentos.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="pt-6 text-center text-slate-500">
              <p>Nenhum orçamento encontrado</p>
            </CardContent>
          </Card>
        ) : (
          orcamentos.map((orcamento) => (
            <Card key={orcamento.id} className="hover:shadow-lg transition-shadow" data-testid={`orcamento-card-${orcamento.id}`}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <FileCheck className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{orcamento.cliente_nome}</h3>
                      <p className="text-sm text-slate-600">{getTipoServicoLabel(orcamento.tipo_servico)}</p>
                    </div>
                  </div>
                  <Badge className={statusColors[orcamento.status]}>
                    {orcamento.status}
                  </Badge>
                </div>
                
                <p className="text-sm text-slate-700 mb-4">{orcamento.descricao}</p>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Mão de Obra:</span>
                    <span className="font-medium text-slate-900">{formatCurrency(orcamento.valor_mao_obra)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Materiais:</span>
                    <span className="font-medium text-slate-900">{formatCurrency(orcamento.valor_materiais)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="font-semibold text-slate-900">Total:</span>
                    <span className="text-lg font-bold text-blue-600">{formatCurrency(orcamento.valor_total)}</span>
                  </div>
                </div>
                
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500">
                    Criado em {new Date(orcamento.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default Orcamentos;
