import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Plus, Edit, Trash2, Users } from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';

const Equipes = () => {
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
  const API = `${BACKEND_URL}/api`;

  const [equipes, setEquipes] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEquipe, setEditingEquipe] = useState(null);
  const [numTecnicos, setNumTecnicos] = useState(1);
  const [formData, setFormData] = useState({
    email: '',
    senha_hash: '',
    telefone: '',
    placa_veiculo: '',
    tecnicos: [{ nome: '' }]
  });

  useEffect(() => {
    fetchEquipes();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingEquipe) {
        await axios.put(`${API}/equipes/${editingEquipe.id}`, formData);
        toast.success('Equipe atualizada com sucesso!');
      } else {
        await axios.post(`${API}/equipes`, formData);
        toast.success('Equipe criada com sucesso!');
      }
      
      setDialogOpen(false);
      resetForm();
      fetchEquipes();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao salvar equipe');
    }
  };

  const handleEdit = (equipe) => {
    setEditingEquipe(equipe);
    setNumTecnicos(equipe.tecnicos?.length || 1);
    setFormData({
      email: equipe.email,
      senha_hash: '',
      telefone: equipe.telefone,
      placa_veiculo: equipe.placa_veiculo || '',
      tecnicos: equipe.tecnicos || [{ nome: '' }]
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
      email: '',
      senha_hash: '',
      telefone: '',
      placa_veiculo: '',
      tecnicos: [{ nome: '' }]
    });
    setNumTecnicos(1);
    setEditingEquipe(null);
  };

  const updateTecnicos = (num) => {
    setNumTecnicos(num);
    const newTecnicos = Array.from({ length: num }, (_, i) => 
      formData.tecnicos[i] || { nome: '' }
    );
    setFormData({ ...formData, tecnicos: newTecnicos });
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Equipes Técnicas</h1>
        
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" />
              Nova Equipe
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingEquipe ? 'Editar Equipe' : 'Nova Equipe'}</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email da Equipe *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="senha">Senha *</Label>
                  <Input
                    id="senha"
                    type="password"
                    value={formData.senha_hash}
                    onChange={(e) => setFormData({...formData, senha_hash: e.target.value})}
                    placeholder={editingEquipe ? "Deixe vazio para manter" : ""}
                    required={!editingEquipe}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="telefone">Telefone *</Label>
                  <Input
                    id="telefone"
                    value={formData.telefone}
                    onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    placeholder="(00) 00000-0000"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="placa">Placa do Veículo</Label>
                  <Input
                    id="placa"
                    value={formData.placa_veiculo}
                    onChange={(e) => setFormData({...formData, placa_veiculo: e.target.value})}
                    placeholder="ABC-1234"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="num_tecnicos">Quantidade de Técnicos</Label>
                <select
                  id="num_tecnicos"
                  value={numTecnicos}
                  onChange={(e) => updateTecnicos(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                >
                  <option value="1">1 Técnico</option>
                  <option value="2">2 Técnicos</option>
                </select>
              </div>

              {formData.tecnicos.map((tecnico, index) => (
                <div key={index}>
                  <Label htmlFor={`tecnico-${index}`}>
                    Nome Completo do Técnico {numTecnicos > 1 ? index + 1 : ''} *
                  </Label>
                  <Input
                    id={`tecnico-${index}`}
                    value={tecnico.nome}
                    onChange={(e) => {
                      const newTecnicos = [...formData.tecnicos];
                      newTecnicos[index] = { nome: e.target.value };
                      setFormData({...formData, tecnicos: newTecnicos});
                    }}
                    placeholder="Nome completo"
                    required
                  />
                </div>
              ))}

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  {editingEquipe ? 'Atualizar' : 'Criar'} Equipe
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {equipes.map((equipe) => (
          <Card key={equipe.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{equipe.email}</h3>
                    <p className="text-xs text-slate-500">{equipe.telefone}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm text-slate-600 mb-4">
                {equipe.placa_veiculo && (
                  <p><strong>Veículo:</strong> {equipe.placa_veiculo}</p>
                )}
                <p><strong>Técnicos:</strong></p>
                <ul className="list-disc list-inside pl-2">
                  {equipe.tecnicos?.map((tecnico, idx) => (
                    <li key={idx}>{tecnico.nome}</li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleEdit(equipe)}
                  className="flex-1"
                >
                  <Edit className="h-3 w-3 mr-1" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDelete(equipe.id)}
                  className="flex-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Deletar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {equipes.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhuma equipe cadastrada</p>
          <p className="text-sm">Clique em "Nova Equipe" para começar</p>
        </div>
      )}
    </div>
  );
};

export default Equipes;
