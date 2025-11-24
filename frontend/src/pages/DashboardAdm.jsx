import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {  
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Calendar,
  Wallet,
  CreditCard,
  Building2,
  Car,
  Briefcase,
  Receipt,
  Trash2,
  Edit
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DashboardAdm = ({ user }) => {
  const [resumo, setResumo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mesAtual, setMesAtual] = useState(new Date().toISOString().slice(0, 7));
  
  // Modals
  const [showModalDespesa, setShowModalDespesa] = useState(false);
  const [showModalReceita, setShowModalReceita] = useState(false);
  
  // Form states
  const [formDespesa, setFormDespesa] = useState({
    categoria: 'folha_impostos',
    subcategoria: '',
    descricao: '',
    valor: '',
    data_vencimento: '',
    data_pagamento: '',
    status: 'pendente',
    observacoes: ''
  });
  
  const [formReceita, setFormReceita] = useState({
    tipo: 'recebida',
    descricao: '',
    valor: '',
    cliente_nome: '',
    data_recebimento: '',
    data_faturamento: '',
    data_conclusao: '',
    data_prevista: '',
    observacoes: ''
  });

  useEffect(() => {
    carregarResumo();
  }, [mesAtual]);

  const carregarResumo = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/dashboard-adm/resumo-financeiro?mes=${mesAtual}`);
      setResumo(response.data);
    } catch (error) {
      console.error('Erro ao carregar resumo:', error);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
    }
  };

  const handleAdicionarDespesa = async () => {
    try {
      const payload = {
        mes: mesAtual,
        categoria: formDespesa.categoria,
        subcategoria: formDespesa.subcategoria || null,
        descricao: formDespesa.descricao,
        valor: parseFloat(formDespesa.valor),
        data_vencimento: formDespesa.data_vencimento || null,
        data_pagamento: formDespesa.data_pagamento || null,
        status: formDespesa.status,
        observacoes: formDespesa.observacoes || null
      };
      
      await axios.post(`${API}/despesas-administrativas`, payload);
      
      toast.success('Despesa adicionada com sucesso!');
      setShowModalDespesa(false);
      setFormDespesa({
        categoria: 'folha_impostos',
        subcategoria: '',
        descricao: '',
        valor: '',
        data_vencimento: '',
        data_pagamento: '',
        status: 'pendente',
        observacoes: ''
      });
      carregarResumo();
    } catch (error) {
      console.error('Erro ao adicionar despesa:', error);
      toast.error('Erro ao adicionar despesa');
    }
  };

  const handleAdicionarReceita = async () => {
    try {
      const payload = {
        mes: mesAtual,
        tipo: formReceita.tipo,
        descricao: formReceita.descricao,
        valor: parseFloat(formReceita.valor),
        cliente_nome: formReceita.cliente_nome || null,
        data_recebimento: formReceita.data_recebimento || null,
        data_faturamento: formReceita.data_faturamento || null,
        data_conclusao: formReceita.data_conclusao || null,
        data_prevista: formReceita.data_prevista || null,
        observacoes: formReceita.observacoes || null
      };
      
      await axios.post(`${API}/receitas`, payload);
      
      toast.success('Receita adicionada com sucesso!');
      setShowModalReceita(false);
      setFormReceita({
        tipo: 'recebida',
        descricao: '',
        valor: '',
        cliente_nome: '',
        data_recebimento: '',
        data_faturamento: '',
        data_conclusao: '',
        data_prevista: '',
        observacoes: ''
      });
      carregarResumo();
    } catch (error) {
      console.error('Erro ao adicionar receita:', error);
      toast.error('Erro ao adicionar receita');
    }
  };

  const handleDeletarDespesa = async (id) => {
    if (!window.confirm('Deseja realmente deletar esta despesa?')) return;
    
    try {
      await axios.delete(`${API}/despesas-administrativas/${id}`);
      toast.success('Despesa deletada com sucesso!');
      carregarResumo();
    } catch (error) {
      console.error('Erro ao deletar despesa:', error);
      toast.error('Erro ao deletar despesa');
    }
  };

  const handleDeletarReceita = async (id) => {
    if (!window.confirm('Deseja realmente deletar esta receita?')) return;
    
    try {
      await axios.delete(`${API}/receitas/${id}`);
      toast.success('Receita deletada com sucesso!');
      carregarResumo();
    } catch (error) {
      console.error('Erro ao deletar receita:', error);
      toast.error('Erro ao deletar receita');
    }
  };

  const formatarMoeda = (valor) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor || 0);
  };

  const getCategoriaLabel = (categoria) => {
    const labels = {
      'folha_impostos': 'Folha e Impostos (INSS/FGTS)',
      'custeio_viagens': 'Custeio de Viagens',
      'impostos': 'Impostos (ISS/Simples)',
      'despesas_adm': 'Despesas ADM',
      'veiculos': 'Despesas com Veículos'
    };
    return labels[categoria] || categoria;
  };

  const getCategoriaIcon = (categoria) => {
    const icons = {
      'folha_impostos': <Briefcase className="h-5 w-5" />,
      'custeio_viagens': <Car className="h-5 w-5" />,
      'impostos': <Receipt className="h-5 w-5" />,
      'despesas_adm': <Building2 className="h-5 w-5" />,
      'veiculos': <Car className="h-5 w-5" />
    };
    return icons[categoria] || <DollarSign className="h-5 w-5" />;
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
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard Administrativo</h1>
        <div className="flex items-center gap-4">
          <Input
            type="month"
            value={mesAtual}
            onChange={(e) => setMesAtual(e.target.value)}
            className="w-48"
          />
          <Button onClick={() => setShowModalDespesa(true)} className="bg-red-600 hover:bg-red-700">
            <Plus className="h-4 w-4 mr-2" />
            Nova Despesa
          </Button>
          <Button onClick={() => setShowModalReceita(true)} className="bg-green-600 hover:bg-green-700">
            <Plus className="h-4 w-4 mr-2" />
            Nova Receita
          </Button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Despesas do Mês</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatarMoeda(resumo?.despesas?.total)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Receitas Recebidas</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatarMoeda(resumo?.receitas?.recebidas?.total)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo do Mês</CardTitle>
            <Wallet className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${resumo?.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatarMoeda(resumo?.saldo)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Despesas por Categoria */}
      <Card>
        <CardHeader>
          <CardTitle>Despesas por Categoria</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(resumo?.despesas?.por_categoria || {}).map(([categoria, valor]) => (
              <div key={categoria} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  {getCategoriaIcon(categoria)}
                  <span className="font-medium">{getCategoriaLabel(categoria)}</span>
                </div>
                <span className="text-lg font-bold text-red-600">{formatarMoeda(valor)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Receitas Futuras */}
      <Card>
        <CardHeader>
          <CardTitle>Receitas Futuras</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="text-sm font-medium text-yellow-700">Faturadas não Recebidas</div>
              <div className="text-2xl font-bold text-yellow-700 mt-2">
                {formatarMoeda(resumo?.receitas?.faturadas_nao_recebidas?.total)}
              </div>
              <div className="text-xs text-yellow-600 mt-1">
                {resumo?.receitas?.faturadas_nao_recebidas?.lista?.length || 0} serviço(s)
              </div>
            </div>

            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="text-sm font-medium text-orange-700">Concluídas não Faturadas</div>
              <div className="text-2xl font-bold text-orange-700 mt-2">
                {formatarMoeda(resumo?.receitas?.concluidas_nao_faturadas?.total)}
              </div>
              <div className="text-xs text-orange-600 mt-1">
                {resumo?.receitas?.concluidas_nao_faturadas?.lista?.length || 0} serviço(s)
              </div>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-sm font-medium text-blue-700">Serviços Futuros</div>
              <div className="text-2xl font-bold text-blue-700 mt-2">
                {formatarMoeda(resumo?.receitas?.futuras?.total)}
              </div>
              <div className="text-xs text-blue-600 mt-1">
                {resumo?.receitas?.futuras?.lista?.length || 0} serviço(s)
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal Nova Despesa */}
      <Dialog open={showModalDespesa} onOpenChange={setShowModalDespesa}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova Despesa Administrativa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Categoria</label>
                <Select value={formDespesa.categoria} onValueChange={(value) => setFormDespesa({...formDespesa, categoria: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="folha_impostos">Folha e Impostos (INSS/FGTS)</SelectItem>
                    <SelectItem value="custeio_viagens">Custeio de Viagens</SelectItem>
                    <SelectItem value="impostos">Impostos (ISS/Simples)</SelectItem>
                    <SelectItem value="despesas_adm">Despesas ADM</SelectItem>
                    <SelectItem value="veiculos">Despesas com Veículos</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium">Subcategoria</label>
                <Input
                  placeholder="Ex: INSS, Alimentação, Energia..."
                  value={formDespesa.subcategoria}
                  onChange={(e) => setFormDespesa({...formDespesa, subcategoria: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Descrição</label>
              <Input
                placeholder="Descrição da despesa"
                value={formDespesa.descricao}
                onChange={(e) => setFormDespesa({...formDespesa, descricao: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Valor</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formDespesa.valor}
                  onChange={(e) => setFormDespesa({...formDespesa, valor: e.target.value})}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Status</label>
                <Select value={formDespesa.status} onValueChange={(value) => setFormDespesa({...formDespesa, status: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Data Vencimento</label>
                <Input
                  type="date"
                  value={formDespesa.data_vencimento}
                  onChange={(e) => setFormDespesa({...formDespesa, data_vencimento: e.target.value})}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Data Pagamento</label>
                <Input
                  type="date"
                  value={formDespesa.data_pagamento}
                  onChange={(e) => setFormDespesa({...formDespesa, data_pagamento: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Observações</label>
              <Input
                placeholder="Observações adicionais"
                value={formDespesa.observacoes}
                onChange={(e) => setFormDespesa({...formDespesa, observacoes: e.target.value})}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowModalDespesa(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAdicionarDespesa} className="bg-red-600 hover:bg-red-700">
                Adicionar Despesa
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Nova Receita */}
      <Dialog open={showModalReceita} onOpenChange={setShowModalReceita}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova Receita</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">Tipo</label>
              <Select value={formReceita.tipo} onValueChange={(value) => setFormReceita({...formReceita, tipo: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recebida">Receita Recebida</SelectItem>
                  <SelectItem value="faturada_nao_recebida">Faturada não Recebida</SelectItem>
                  <SelectItem value="concluida_nao_faturada">Concluída não Faturada</SelectItem>
                  <SelectItem value="futura">Serviço Futuro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Descrição</label>
              <Input
                placeholder="Descrição do serviço"
                value={formReceita.descricao}
                onChange={(e) => setFormReceita({...formReceita, descricao: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Valor</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formReceita.valor}
                  onChange={(e) => setFormReceita({...formReceita, valor: e.target.value})}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Cliente</label>
                <Input
                  placeholder="Nome do cliente"
                  value={formReceita.cliente_nome}
                  onChange={(e) => setFormReceita({...formReceita, cliente_nome: e.target.value})}
                />
              </div>
            </div>

            {formReceita.tipo === 'recebida' && (
              <div>
                <label className="text-sm font-medium">Data Recebimento</label>
                <Input
                  type="date"
                  value={formReceita.data_recebimento}
                  onChange={(e) => setFormReceita({...formReceita, data_recebimento: e.target.value})}
                />
              </div>
            )}

            {formReceita.tipo === 'faturada_nao_recebida' && (
              <div>
                <label className="text-sm font-medium">Data Faturamento</label>
                <Input
                  type="date"
                  value={formReceita.data_faturamento}
                  onChange={(e) => setFormReceita({...formReceita, data_faturamento: e.target.value})}
                />
              </div>
            )}

            {formReceita.tipo === 'concluida_nao_faturada' && (
              <div>
                <label className="text-sm font-medium">Data Conclusão</label>
                <Input
                  type="date"
                  value={formReceita.data_conclusao}
                  onChange={(e) => setFormReceita({...formReceita, data_conclusao: e.target.value})}
                />
              </div>
            )}

            {formReceita.tipo === 'futura' && (
              <div>
                <label className="text-sm font-medium">Data Prevista</label>
                <Input
                  type="date"
                  value={formReceita.data_prevista}
                  onChange={(e) => setFormReceita({...formReceita, data_prevista: e.target.value})}
                />
              </div>
            )}

            <div>
              <label className="text-sm font-medium">Observações</label>
              <Input
                placeholder="Observações adicionais"
                value={formReceita.observacoes}
                onChange={(e) => setFormReceita({...formReceita, observacoes: e.target.value})}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowModalReceita(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAdicionarReceita} className="bg-green-600 hover:bg-green-700">
                Adicionar Receita
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardAdm;
