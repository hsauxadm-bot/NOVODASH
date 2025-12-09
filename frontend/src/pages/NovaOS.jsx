import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Save, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TIPOS_SERVICO = [
  { value: 'NI - Nova Instalação', label: 'NI – Nova Instalação' },
  { value: 'MP - Manutenção Preventiva', label: 'MP – Manutenção Preventiva' },
  { value: 'MC - Manutenção Corretiva', label: 'MC – Manutenção Corretiva' },
  { value: 'VT - Visita Técnica', label: 'VT – Visita Técnica' },
  { value: 'IE - Instalação de Equipamentos', label: 'IE – Instalação de Equipamentos' },
];

function NovaOS() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [equipes, setEquipes] = useState([]);
  
  const [formData, setFormData] = useState({
    tipo_servico: '',
    cliente_id: '',
    equipe_id: '',
    prazo_final: '',
    descricao: '',
    observacoes: ''
  });

  useEffect(() => {
    carregarClientes();
    carregarEquipes();
  }, []);

  const carregarClientes = async () => {
    try {
      const response = await axios.get(`${API}/clientes`);
      // Ordenar alfabeticamente
      const clientesOrdenados = response.data.sort((a, b) => 
        (a.nome || '').localeCompare(b.nome || '')
      );
      setClientes(clientesOrdenados);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      toast.error('Erro ao carregar clientes');
    }
  };

  const carregarEquipes = async () => {
    try {
      const response = await axios.get(`${API}/equipes`);
      // Filtrar apenas equipes ativas
      const equipesAtivas = response.data.filter(eq => eq.ativa);
      setEquipes(equipesAtivas);
    } catch (error) {
      console.error('Erro ao carregar equipes:', error);
      toast.error('Erro ao carregar equipes');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validações
    if (!formData.tipo_servico) {
      toast.error('Selecione o tipo de serviço');
      return;
    }
    
    if (!formData.cliente_id) {
      toast.error('Selecione um cliente');
      return;
    }
    
    if (!formData.equipe_id) {
      toast.error('Selecione uma equipe');
      return;
    }
    
    if (!formData.prazo_final) {
      toast.error('Informe o prazo final');
      return;
    }
    
    // Validar data no passado
    const prazoDate = new Date(formData.prazo_final);
    if (prazoDate < new Date()) {
      toast.error('O prazo final não pode ser no passado');
      return;
    }

    setLoading(true);
    
    try {
      await axios.post(`${API}/os`, formData);
      toast.success('Ordem de Serviço criada com sucesso!');
      navigate('/os');
    } catch (error) {
      console.error('Erro ao criar OS:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar OS');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/os')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Nova Ordem de Serviço</h1>
          <p className="text-slate-600 mt-1">Criar nova OS</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Dados da OS
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Tipo de Serviço */}
            <div>
              <Label htmlFor="tipo_servico">Tipo de Serviço *</Label>
              <Select
                value={formData.tipo_servico}
                onValueChange={(value) => setFormData({ ...formData, tipo_servico: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo de serviço" />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_SERVICO.map((tipo) => (
                    <SelectItem key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cliente */}
            <div>
              <Label htmlFor="cliente_id">Cliente *</Label>
              <Select
                value={formData.cliente_id}
                onValueChange={(value) => setFormData({ ...formData, cliente_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o cliente" />
                </SelectTrigger>
                <SelectContent>
                  {clientes.map((cliente) => (
                    <SelectItem key={cliente.id} value={cliente.id}>
                      {cliente.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500 mt-1">
                {clientes.length} clientes cadastrados
              </p>
            </div>

            {/* Equipe */}
            <div>
              <Label htmlFor="equipe_id">Equipe Responsável *</Label>
              <Select
                value={formData.equipe_id}
                onValueChange={(value) => setFormData({ ...formData, equipe_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a equipe" />
                </SelectTrigger>
                <SelectContent>
                  {equipes.map((equipe) => (
                    <SelectItem key={equipe.id} value={equipe.id}>
                      {equipe.nome || equipe.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500 mt-1">
                {equipes.length} equipes ativas
              </p>
            </div>

            {/* Prazo Final */}
            <div>
              <Label htmlFor="prazo_final">Prazo Final de Execução *</Label>
              <Input
                type="datetime-local"
                id="prazo_final"
                value={formData.prazo_final}
                onChange={(e) => setFormData({ ...formData, prazo_final: e.target.value })}
                className="mt-1"
              />
            </div>

            {/* Descrição */}
            <div>
              <Label htmlFor="descricao">Descrição Detalhada do Serviço</Label>
              <Textarea
                id="descricao"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                rows={4}
                placeholder="Descreva os detalhes do serviço a ser executado..."
                className="mt-1"
              />
            </div>

            {/* Observações */}
            <div>
              <Label htmlFor="observacoes">Observações Internas</Label>
              <Textarea
                id="observacoes"
                value={formData.observacoes}
                onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                rows={3}
                placeholder="Observações para uso interno..."
                className="mt-1"
              />
            </div>

            {/* Botões */}
            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/os')}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1"
              >
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'Criando...' : 'Criar OS'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

export default NovaOS;