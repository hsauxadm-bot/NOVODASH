import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Plus, Search, User, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import FichaFuncionarioModal from '../components/FichaFuncionarioModal';
import SelecionarFormularioModal from '../components/SelecionarFormularioModal';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const FuncionariosRH = ({ user }) => {
  const [funcionarios, setFuncionarios] = useState([]);
  const [equipes, setEquipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroSituacao, setFiltroSituacao] = useState('');
  const [fichaModalOpen, setFichaModalOpen] = useState(false);
  const [formularioModalOpen, setFormularioModalOpen] = useState(false);
  const [funcionarioSelecionado, setFuncionarioSelecionado] = useState(null);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [funcResponse, equipesResponse] = await Promise.all([
        axios.get(`${API_URL}/api/rh/funcionarios`),
        axios.get(`${API_URL}/api/equipes`)
      ]);
      setFuncionarios(funcResponse.data);
      setEquipes(equipesResponse.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const getEquipeDoFuncionario = (funcionarioId) => {
    return equipes.find(eq => 
      eq.membros?.some(m => m.funcionario_id === funcionarioId)
    );
  };

  const getSituacaoBadge = (situacao) => {
    const badges = {
      ativo: <Badge className="bg-green-500">Ativo</Badge>,
      desligado: <Badge className="bg-gray-500">Desligado</Badge>,
      ferias: <Badge className="bg-blue-500">Férias</Badge>,
      afastado: <Badge className="bg-yellow-500">Afastado</Badge>,
      experiencia: <Badge className="bg-orange-500">Experiência</Badge>
    };
    return badges[situacao] || <Badge>{situacao}</Badge>;
  };

  const funcionariosFiltrados = funcionarios.filter(f => {
    const matchSearch = !search || 
      f.nome_completo.toLowerCase().includes(search.toLowerCase()) ||
      f.cpf.includes(search) ||
      f.dados_contratuais?.cargo_nome?.toLowerCase().includes(search.toLowerCase());
    
    const matchSituacao = !filtroSituacao || f.situacao === filtroSituacao;
    
    return matchSearch && matchSituacao;
  });

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Funcionários</h1>
          <p className="text-slate-600">Gestão de colaboradores</p>
        </div>
        {['admin', 'rh'].includes(user?.role) && (
          <Button onClick={() => window.location.href = '/rh/funcionarios/novo'}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Funcionário
          </Button>
        )}
      </div>

      {/* Filtros */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
          <Input
            type="text"
            placeholder="Buscar por nome, CPF ou cargo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <select
          value={filtroSituacao}
          onChange={(e) => setFiltroSituacao(e.target.value)}
          className="px-4 py-2 border rounded-md"
        >
          <option value="">Todas situações</option>
          <option value="ativo">Ativo</option>
          <option value="experiencia">Experiência</option>
          <option value="ferias">Férias</option>
          <option value="afastado">Afastado</option>
          <option value="desligado">Desligado</option>
        </select>
      </div>

      {/* Lista de Funcionários */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {funcionariosFiltrados.map(funcionario => (
          <Card key={funcionario.id} className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => window.location.href = `/rh/funcionarios/${funcionario.id}`}
          >
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg">{funcionario.nome_completo}</h3>
                    <p className="text-sm text-slate-600">{funcionario.dados_contratuais?.cargo_nome}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {getSituacaoBadge(funcionario.situacao)}
                  {(() => {
                    const equipe = getEquipeDoFuncionario(funcionario.id);
                    return equipe ? (
                      <Badge className="bg-orange-500 text-xs">
                        Ocupado: {equipe.nome}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300 text-xs">
                        Disponível
                      </Badge>
                    );
                  })()}
                </div>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">CPF:</span>
                  <span className="font-semibold">{funcionario.cpf}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Admissão:</span>
                  <span className="font-semibold">
                    {new Date(funcionario.dados_contratuais?.data_admissao).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Setor:</span>
                  <span className="font-semibold">{funcionario.dados_contratuais?.area_setor}</span>
                </div>
              </div>
              
              <div className="mt-4 flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setFuncionarioSelecionado(funcionario);
                    setFichaModalOpen(true);
                  }}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Ver Ficha
                </Button>
                <Button 
                  variant="outline"
                  size="sm" 
                  onClick={(e) => {
                    e.stopPropagation();
                    window.location.href = `/rh/funcionarios/${funcionario.id}/editar`;
                  }}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Editar
                </Button>
              </div>
              <div className="mt-2">
                <Button 
                  size="sm" 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFuncionarioSelecionado(funcionario);
                    setFormularioModalOpen(true);
                  }}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Gerar Formulários
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {funcionariosFiltrados.length === 0 && (
        <div className="text-center py-12">
          <User className="h-16 w-16 mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">Nenhum funcionário encontrado</p>
        </div>
      )}

      {/* Modal da Ficha do Funcionário */}
      <FichaFuncionarioModal
        open={fichaModalOpen}
        onClose={() => setFichaModalOpen(false)}
        funcionario={funcionarioSelecionado}
      />

      {/* Modal de Seleção de Formulários */}
      <SelecionarFormularioModal
        isOpen={formularioModalOpen}
        onClose={() => setFormularioModalOpen(false)}
        funcionario={funcionarioSelecionado}
      />
    </div>
  );
};

export default FuncionariosRH;
