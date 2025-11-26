import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Wrench, Phone, Mail, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Oficinas = ({ user }) => {
  const [oficinas, setOficinas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [oficinaSelecionada, setOficinaSelecionada] = useState(null);
  
  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'externa',
    cnpj: '',
    telefone: '',
    email: '',
    endereco: '',
    cidade: '',
    uf: '',
    especialidades: '',
    observacoes: ''
  });

  useEffect(() => {
    carregarOficinas();
  }, []);

  const carregarOficinas = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/oficinas`);
      setOficinas(response.data);
    } catch (error) {
      console.error('Erro ao carregar oficinas:', error);
      toast.error('Erro ao carregar oficinas');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const oficina = {
        ...formData,
        especialidades: formData.especialidades.split(',').map(e => e.trim()).filter(e => e)
      };
      
      if (oficinaSelecionada) {
        await axios.put(`${API_URL}/api/oficinas/${oficinaSelecionada.id}`, oficina);
        toast.success('Oficina atualizada com sucesso!');
      } else {
        await axios.post(`${API_URL}/api/oficinas`, oficina);
        toast.success('Oficina cadastrada com sucesso!');
      }
      
      setDialogAberto(false);
      setOficinaSelecionada(null);
      resetForm();
      carregarOficinas();
    } catch (error) {
      console.error('Erro ao salvar oficina:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar oficina');
    }
  };

  const resetForm = () => {
    setFormData({
      nome: '',
      tipo: 'externa',
      cnpj: '',
      telefone: '',
      email: '',
      endereco: '',
      cidade: '',
      uf: '',
      especialidades: '',
      observacoes: ''
    });
  };

  const handleEditar = (oficina) => {
    setOficinaSelecionada(oficina);
    setFormData({
      nome: oficina.nome,
      tipo: oficina.tipo,
      cnpj: oficina.cnpj || '',
      telefone: oficina.telefone || '',
      email: oficina.email || '',
      endereco: oficina.endereco || '',
      cidade: oficina.cidade || '',
      uf: oficina.uf || '',
      especialidades: oficina.especialidades?.join(', ') || '',
      observacoes: oficina.observacoes || ''
    });
    setDialogAberto(true);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Oficinas</h1>
          <p className="text-slate-600">Gestão de oficinas e prestadores de serviço</p>
        </div>
        {['admin', 'supervisor'].includes(user?.role) && (
          <Button onClick={() => {
            setOficinaSelecionada(null);
            resetForm();
            setDialogAberto(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Oficina
          </Button>
        )}
      </div>

      {/* Lista de Oficinas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {oficinas.map(oficina => (
          <Card key={oficina.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                    <Wrench className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{oficina.nome}</CardTitle>
                    <p className="text-sm text-slate-600">
                      {oficina.tipo === 'interna' ? 'Oficina Interna' : 'Oficina Externa'}
                    </p>
                  </div>
                </div>
                {oficina.ativa ? (
                  <Badge className="bg-green-500">Ativa</Badge>
                ) : (
                  <Badge className="bg-gray-500">Inativa</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                {oficina.telefone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{oficina.telefone}</span>
                  </div>
                )}
                
                {oficina.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="text-xs">{oficina.email}</span>
                  </div>
                )}
                
                {oficina.cidade && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{oficina.cidade} - {oficina.uf}</span>
                  </div>
                )}
                
                {oficina.especialidades && oficina.especialidades.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs text-slate-500 mb-1">Especialidades:</p>
                    <div className="flex flex-wrap gap-1">
                      {oficina.especialidades.map((esp, i) => (
                        <Badge key={i} variant="outline" className="text-xs">{esp}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {['admin', 'supervisor'].includes(user?.role) && (
                <div className="mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => handleEditar(oficina)}
                  >
                    Editar
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {oficinas.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Wrench className="h-16 w-16 mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">Nenhuma oficina cadastrada</p>
          </CardContent>
        </Card>
      )}

      {/* Dialog Cadastro/Edição */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{oficinaSelecionada ? 'Editar Oficina' : 'Nova Oficina'}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nome">Nome da Oficina *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({...formData, nome: e.target.value})}
                  placeholder="Auto Mecânica Silva"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="tipo">Tipo *</Label>
                <select
                  id="tipo"
                  value={formData.tipo}
                  onChange={(e) => setFormData({...formData, tipo: e.target.value})}
                  className="w-full p-2 border rounded-md"
                  required
                >
                  <option value="interna">Oficina Interna</option>
                  <option value="externa">Oficina Externa</option>
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cnpj">CNPJ</Label>
                <Input
                  id="cnpj"
                  value={formData.cnpj}
                  onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                  placeholder="00.000.000/0000-00"
                />
              </div>
              
              <div>
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  value={formData.telefone}
                  onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                  placeholder="(11) 98765-4321"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="contato@oficina.com"
              />
            </div>
            
            <div>
              <Label htmlFor="endereco">Endereço</Label>
              <Input
                id="endereco"
                value={formData.endereco}
                onChange={(e) => setFormData({...formData, endereco: e.target.value})}
                placeholder="Rua das Oficinas, 123"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <Label htmlFor="cidade">Cidade</Label>
                <Input
                  id="cidade"
                  value={formData.cidade}
                  onChange={(e) => setFormData({...formData, cidade: e.target.value})}
                  placeholder="São Paulo"
                />
              </div>
              
              <div>
                <Label htmlFor="uf">UF</Label>
                <Input
                  id="uf"
                  value={formData.uf}
                  onChange={(e) => setFormData({...formData, uf: e.target.value.toUpperCase()})}
                  placeholder="SP"
                  maxLength={2}
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="especialidades">Especialidades (separadas por vírgula)</Label>
              <Input
                id="especialidades"
                value={formData.especialidades}
                onChange={(e) => setFormData({...formData, especialidades: e.target.value})}
                placeholder="mecanica, eletrica, funilaria"
              />
            </div>
            
            <div>
              <Label htmlFor="observacoes">Observações</Label>
              <textarea
                id="observacoes"
                value={formData.observacoes}
                onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
                className="w-full p-2 border rounded-md"
                rows="3"
                placeholder="Informações adicionais..."
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => {
                setDialogAberto(false);
                setOficinaSelecionada(null);
              }} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                {oficinaSelecionada ? 'Atualizar' : 'Cadastrar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Oficinas;
