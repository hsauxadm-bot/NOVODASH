import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Briefcase, Edit } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const CargosRH = ({ user }) => {
  const [cargos, setCargos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [cargoSelecionado, setCargoSelecionado] = useState(null);
  
  const [formData, setFormData] = useState({
    codigo: '',
    nome: '',
    area_setor: '',
    versao: '1.0',
    data_versao: new Date().toISOString().split('T')[0],
    escolaridade_minima: '',
    experiencia_minima: '',
    cursos_obrigatorios: '',
    atribuicoes: '',
    responsabilidades: ''
  });

  useEffect(() => {
    carregarCargos();
  }, []);

  const carregarCargos = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/rh/cargos`);
      setCargos(response.data);
    } catch (error) {
      console.error('Erro ao carregar cargos:', error);
      toast.error('Erro ao carregar cargos');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const cargo = {
        ...formData,
        cursos_obrigatorios: formData.cursos_obrigatorios.split(',').map(c => c.trim()).filter(c => c),
        competencias_tecnicas: [],
        competencias_comportamentais: [],
        requisitos_bip: []
      };
      
      if (cargoSelecionado) {
        await axios.put(`${API_URL}/api/rh/cargos/${cargoSelecionado.id}`, cargo);
        toast.success('Cargo atualizado com sucesso!');
      } else {
        await axios.post(`${API_URL}/api/rh/cargos`, cargo);
        toast.success('Cargo cadastrado com sucesso!');
      }
      
      setDialogAberto(false);
      setCargoSelecionado(null);
      setFormData({
        codigo: '',
        nome: '',
        area_setor: '',
        versao: '1.0',
        data_versao: new Date().toISOString().split('T')[0],
        escolaridade_minima: '',
        experiencia_minima: '',
        cursos_obrigatorios: '',
        atribuicoes: '',
        responsabilidades: ''
      });
      carregarCargos();
    } catch (error) {
      console.error('Erro ao salvar cargo:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar cargo');
    }
  };

  const handleEditar = (cargo) => {
    setCargoSelecionado(cargo);
    setFormData({
      codigo: cargo.codigo,
      nome: cargo.nome,
      area_setor: cargo.area_setor,
      versao: cargo.versao,
      data_versao: cargo.data_versao,
      escolaridade_minima: cargo.escolaridade_minima,
      experiencia_minima: cargo.experiencia_minima,
      cursos_obrigatorios: cargo.cursos_obrigatorios.join(', '),
      atribuicoes: cargo.atribuicoes,
      responsabilidades: cargo.responsabilidades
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
          <h1 className="text-3xl font-bold text-slate-900">Descrição de Cargos (FO05)</h1>
          <p className="text-slate-600">Gestão de requisitos e competências por cargo</p>
        </div>
        {['admin', 'rh'].includes(user?.role) && (
          <Button onClick={() => {
            setCargoSelecionado(null);
            setDialogAberto(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Cargo
          </Button>
        )}
      </div>

      {/* Lista de Cargos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cargos.map(cargo => (
          <Card key={cargo.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                    <Briefcase className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{cargo.nome}</CardTitle>
                    <p className="text-sm text-slate-600">{cargo.codigo}</p>
                  </div>
                </div>
                {cargo.ativo ? (
                  <Badge className="bg-green-500">Ativo</Badge>
                ) : (
                  <Badge className="bg-gray-500">Inativo</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-slate-600 font-semibold">Área/Setor:</span>
                  <p>{cargo.area_setor}</p>
                </div>
                <div>
                  <span className="text-slate-600 font-semibold">Escolaridade:</span>
                  <p>{cargo.escolaridade_minima}</p>
                </div>
                <div>
                  <span className="text-slate-600 font-semibold">Experiência:</span>
                  <p>{cargo.experiencia_minima}</p>
                </div>
                {cargo.cursos_obrigatorios.length > 0 && (
                  <div>
                    <span className="text-slate-600 font-semibold">Cursos:</span>
                    <p className="text-xs">{cargo.cursos_obrigatorios.join(', ')}</p>
                  </div>
                )}
                <div className="pt-2">
                  <span className="text-xs text-slate-500">Versão: {cargo.versao} ({cargo.data_versao})</span>
                </div>
              </div>
              
              {['admin', 'rh'].includes(user?.role) && (
                <div className="mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => handleEditar(cargo)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Editar
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialog Cadastro/Edição */}
      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{cargoSelecionado ? 'Editar Cargo' : 'Novo Cargo'}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="codigo">Código *</Label>
                <Input
                  id="codigo"
                  value={formData.codigo}
                  onChange={(e) => setFormData({...formData, codigo: e.target.value})}
                  placeholder="DC-001"
                  required
                  disabled={!!cargoSelecionado}
                />
              </div>
              <div>
                <Label htmlFor="nome">Nome do Cargo *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({...formData, nome: e.target.value})}
                  placeholder="Técnico Mecânico"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="area">Área/Setor *</Label>
                <Input
                  id="area"
                  value={formData.area_setor}
                  onChange={(e) => setFormData({...formData, area_setor: e.target.value})}
                  placeholder="Operações"
                  required
                />
              </div>
              <div>
                <Label htmlFor="versao">Versão</Label>
                <Input
                  id="versao"
                  value={formData.versao}
                  onChange={(e) => setFormData({...formData, versao: e.target.value})}
                  placeholder="1.0"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="escolaridade">Escolaridade Mínima *</Label>
              <Input
                id="escolaridade"
                value={formData.escolaridade_minima}
                onChange={(e) => setFormData({...formData, escolaridade_minima: e.target.value})}
                placeholder="Ensino Médio Completo"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="experiencia">Experiência Mínima *</Label>
              <Input
                id="experiencia"
                value={formData.experiencia_minima}
                onChange={(e) => setFormData({...formData, experiencia_minima: e.target.value})}
                placeholder="2 anos na função"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="cursos">Cursos Obrigatórios (separados por vírgula)</Label>
              <Input
                id="cursos"
                value={formData.cursos_obrigatorios}
                onChange={(e) => setFormData({...formData, cursos_obrigatorios: e.target.value})}
                placeholder="NR10, NR35"
              />
            </div>
            
            <div>
              <Label htmlFor="atribuicoes">Atribuições e Atividades *</Label>
              <textarea
                id="atribuicoes"
                value={formData.atribuicoes}
                onChange={(e) => setFormData({...formData, atribuicoes: e.target.value})}
                className="w-full p-2 border rounded"
                rows="4"
                required
                placeholder="Descreva as principais atividades do cargo..."
              />
            </div>
            
            <div>
              <Label htmlFor="responsabilidades">Responsabilidades *</Label>
              <textarea
                id="responsabilidades"
                value={formData.responsabilidades}
                onChange={(e) => setFormData({...formData, responsabilidades: e.target.value})}
                className="w-full p-2 border rounded"
                rows="4"
                required
                placeholder="Descreva as responsabilidades..."
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => {
                setDialogAberto(false);
                setCargoSelecionado(null);
              }} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                {cargoSelecionado ? 'Atualizar' : 'Cadastrar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CargosRH;
