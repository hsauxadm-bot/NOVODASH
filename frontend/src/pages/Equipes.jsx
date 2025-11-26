import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Users, CheckCircle, XCircle, User, Truck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';

const Equipes = () => {
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
  const API = `${BACKEND_URL}/api`;

  const [equipes, setEquipes] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEquipe, setEditingEquipe] = useState(null);
  
  const [formData, setFormData] = useState({
    nome: '',
    codigo: '',
    email: '',
    senha: '',
    telefone: '',
    veiculo_id: '',
    veiculo_placa: '',
    quantidade_tecnicos: 2,
    membros: []
  });

  useEffect(() => {
    fetchEquipes();
    fetchFuncionarios();
    fetchVeiculos();
  }, []);

  const fetchEquipes = async () => {
    try {
      const response = await axios.get(`${API}/equipes`);
      setEquipes(response.data);
    } catch (error) {
      console.error('Error fetching equipes:', error);
      toast.error('Erro ao carregar equipes');
    }
  };

  const fetchFuncionarios = async () => {
    try {
      const response = await axios.get(`${API}/rh/funcionarios`);
      setFuncionarios(response.data);
    } catch (error) {
      console.error('Error fetching funcionarios:', error);
      toast.error('Erro ao carregar funcionários');
    }
  };

  const fetchVeiculos = async () => {
    try {
      const response = await axios.get(`${API}/veiculos`);
      setVeiculos(response.data);
    } catch (error) {
      console.error('Error fetching veiculos:', error);
      toast.error('Erro ao carregar veículos');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.membros.length === 0) {
      toast.error('Selecione pelo menos um técnico para a equipe');
      return;
    }
    
    try {
      const payload = {
        ...formData,
        ativa: true
      };

      if (editingEquipe) {
        await axios.put(`${API}/equipes/${editingEquipe.id}`, payload);
        toast.success('Equipe atualizada com sucesso!');
      } else {
        await axios.post(`${API}/equipes`, payload);
        toast.success('Equipe criada com sucesso!');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchEquipes();
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar equipe');
    }
  };

  const handleEdit = (equipe) => {
    setEditingEquipe(equipe);
    setFormData({
      nome: equipe.nome || '',
      codigo: equipe.codigo || '',
      email: equipe.email || '',
      senha: '',
      telefone: equipe.telefone || '',
      veiculo_id: equipe.veiculo_id || '',
      veiculo_placa: equipe.veiculo_placa || '',
      quantidade_tecnicos: equipe.membros?.length || 2,
      membros: equipe.membros || []
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja deletar esta equipe?')) return;
    
    try {
      await axios.delete(`${API}/equipes/${id}`);
      toast.success('Equipe deletada com sucesso!');
      fetchEquipes();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao deletar equipe');
    }
  };

  const resetForm = () => {
    setFormData({
      nome: '',
      codigo: '',
      email: '',
      senha: '',
      telefone: '',
      veiculo_id: '',
      veiculo_placa: '',
      quantidade_tecnicos: 2,
      membros: []
    });
    setEditingEquipe(null);
  };

  const toggleTecnico = (funcionario) => {
    const existe = formData.membros.find(m => m.funcionario_id === funcionario.id);
    
    if (existe) {
      // Remove
      setFormData({
        ...formData,
        membros: formData.membros.filter(m => m.funcionario_id !== funcionario.id)
      });
    } else {
      // Adiciona
      if (formData.membros.length >= formData.quantidade_tecnicos) {
        toast.error(`Você só pode adicionar ${formData.quantidade_tecnicos} técnicos`);
        return;
      }
      
      setFormData({
        ...formData,
        membros: [...formData.membros, {
          funcionario_id: funcionario.id,
          nome: funcionario.nome_completo,
          cargo: funcionario.dados_contratuais?.cargo_nome || 'Técnico',
          lider: formData.membros.length === 0 // Primeiro é líder
        }]
      });
    }
  };

  const isTecnicoOcupado = (funcionarioId) => {
    if (editingEquipe && editingEquipe.membros?.some(m => m.funcionario_id === funcionarioId)) {
      return null; // Não está ocupado se é da própria equipe
    }
    
    const equipesComTecnico = equipes.filter(eq => 
      eq.membros?.some(m => m.funcionario_id === funcionarioId)
    );
    
    return equipesComTecnico.length > 0 ? equipesComTecnico[0] : null;
  };

  const isTecnicoSelecionado = (funcionarioId) => {
    return formData.membros.some(m => m.funcionario_id === funcionarioId);
  };

  const handleVeiculoChange = (veiculoId) => {
    const veiculo = veiculos.find(v => v.id === veiculoId);
    setFormData({
      ...formData,
      veiculo_id: veiculoId,
      veiculo_placa: veiculo?.placa || ''
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Gestão de Equipes</h1>
          <p className="text-slate-600">Cadastro e gerenciamento de equipes de campo</p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Nova Equipe
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingEquipe ? 'Editar Equipe' : 'Nova Equipe'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Informações Básicas */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900">Informações da Equipe</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Nome da Equipe *</Label>
                    <Input
                      placeholder="Ex: Equipe de Campo 1"
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div>
                    <Label>Código (opcional)</Label>
                    <Input
                      placeholder="Ex: EQ-01"
                      value={formData.codigo}
                      onChange={(e) => setFormData({...formData, codigo: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>E-mail da Equipe *</Label>
                    <Input
                      type="email"
                      placeholder="equipe@empresa.com"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div>
                    <Label>Senha de Acesso *</Label>
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={formData.senha}
                      onChange={(e) => setFormData({...formData, senha: e.target.value})}
                      required={!editingEquipe}
                    />
                    {editingEquipe && (
                      <p className="text-xs text-slate-500 mt-1">Deixe em branco para manter a senha atual</p>
                    )}
                  </div>
                </div>

                <div>
                  <Label>Número de Contato Corporativo *</Label>
                  <Input
                    placeholder="(11) 98765-4321"
                    value={formData.telefone}
                    onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    required
                  />
                </div>
              </div>

              {/* Veículo */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900">Veículo</h3>
                
                <div>
                  <Label>Veículo Designado *</Label>
                  <Select 
                    value={formData.veiculo_id} 
                    onValueChange={handleVeiculoChange}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um veículo" />
                    </SelectTrigger>
                    <SelectContent>
                      {veiculos.map(veiculo => (
                        <SelectItem key={veiculo.id} value={veiculo.id}>
                          <div className="flex items-center gap-2">
                            <Truck className="w-4 h-4" />
                            {veiculo.placa} - {veiculo.marca} {veiculo.modelo} ({veiculo.cor})
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Técnicos */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">Composição da Equipe</h3>
                  <div className="flex items-center gap-2">
                    <Label>Quantidade de Técnicos:</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={formData.quantidade_tecnicos}
                      onChange={(e) => {
                        const num = parseInt(e.target.value) || 1;
                        setFormData({
                          ...formData,
                          quantidade_tecnicos: num,
                          membros: formData.membros.slice(0, num)
                        });
                      }}
                      className="w-20"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-sm text-slate-600 mb-3">
                    Selecionados: {formData.membros.length} / {formData.quantidade_tecnicos}
                  </p>
                  
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {funcionarios.map(funcionario => {
                      const equipaOcupada = isTecnicoOcupado(funcionario.id);
                      const selecionado = isTecnicoSelecionado(funcionario.id);
                      const isDisponivel = !equipaOcupada || selecionado;
                      
                      return (
                        <div
                          key={funcionario.id}
                          className={`flex items-center justify-between p-3 rounded border transition-colors ${
                            selecionado 
                              ? 'bg-blue-50 border-blue-300' 
                              : isDisponivel
                              ? 'bg-white border-slate-200 hover:bg-slate-50'
                              : 'bg-slate-100 border-slate-300 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <Checkbox
                              checked={selecionado}
                              onCheckedChange={() => toggleTecnico(funcionario)}
                              disabled={!isDisponivel}
                            />
                            
                            <User className={`w-5 h-5 ${selecionado ? 'text-blue-600' : 'text-slate-400'}`} />
                            
                            <div className="flex-1">
                              <p className="font-medium text-slate-900">
                                {funcionario.nome_completo}
                              </p>
                              <p className="text-sm text-slate-600">
                                {funcionario.dados_contratuais?.cargo_nome || 'Técnico'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {funcionario.habilitacao?.possui_cnh && (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                                CNH {funcionario.habilitacao.categoria_cnh}
                              </Badge>
                            )}
                            
                            {isDisponivel ? (
                              <Badge className="bg-green-500 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" />
                                Disponível
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="flex items-center gap-1">
                                <XCircle className="w-3 h-3" />
                                Ocupado: {equipaOcupada?.nome}
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4 border-t">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setDialogOpen(false);
                    resetForm();
                  }}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {editingEquipe ? 'Atualizar Equipe' : 'Criar Equipe'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lista de Equipes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {equipes.map(equipe => (
          <Card key={equipe.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{equipe.nome}</CardTitle>
                    {equipe.codigo && (
                      <p className="text-sm text-slate-500">{equipe.codigo}</p>
                    )}
                  </div>
                </div>
                
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(equipe)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(equipe.id)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="font-medium">E-mail:</span>
                  <span>{equipe.email || 'Não informado'}</span>
                </div>
                
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="font-medium">Telefone:</span>
                  <span>{equipe.telefone || 'Não informado'}</span>
                </div>
                
                {equipe.veiculo_placa && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Truck className="w-4 h-4" />
                    <span className="font-medium">Veículo:</span>
                    <span>{equipe.veiculo_placa}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t">
                <p className="text-sm font-medium text-slate-700 mb-2">
                  Membros ({equipe.membros?.length || 0}):
                </p>
                <div className="space-y-1">
                  {equipe.membros?.map((membro, idx) => (
                    <div 
                      key={idx}
                      className="flex items-center gap-2 text-sm"
                    >
                      <User className="w-3 h-3 text-slate-400" />
                      <span className="text-slate-700">{membro.nome}</span>
                      {membro.lider && (
                        <Badge variant="outline" className="text-xs">Líder</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {equipes.length === 0 && (
        <div className="text-center py-12 bg-slate-50 rounded-lg">
          <Users className="w-12 h-12 mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">Nenhuma equipe cadastrada</p>
          <p className="text-sm text-slate-400">Clique em "Nova Equipe" para começar</p>
        </div>
      )}
    </div>
  );
};

export default Equipes;
