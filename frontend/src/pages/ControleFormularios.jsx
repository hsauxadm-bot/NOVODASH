import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Search, FileText, Edit, Trash2, History, Image, Upload } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ControleFormularios = () => {
  const navigate = useNavigate();
  const [formularios, setFormularios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    carregarFormularios();
  }, []);

  const carregarFormularios = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/formularios/`);
      setFormularios(response.data);
    } catch (error) {
      console.error('Erro ao carregar formulários:', error);
      toast.error('Erro ao carregar formulários');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, codigo) => {
    if (!window.confirm(`Deseja realmente excluir o formulário ${codigo}?`)) {
      return;
    }

    try {
      await axios.delete(`${API_URL}/api/formularios/${id}`);
      toast.success('Formulário excluído com sucesso');
      carregarFormularios();
    } catch (error) {
      console.error('Erro ao excluir formulário:', error);
      toast.error('Erro ao excluir formulário');
    }
  };

  const handleImportar = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf')) {
      toast.error('Apenas arquivos PDF são suportados');
      return;
    }

    try {
      setImporting(true);
      const formData = new FormData();
      formData.append('arquivo', file);

      const response = await axios.post(`${API_URL}/api/formularios/importar`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success(response.data.message);
      carregarFormularios();
      
      // Redirecionar para edição
      navigate(`/admin/formularios/editar/${response.data.id}`);
    } catch (error) {
      console.error('Erro ao importar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao importar formulário');
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      ativo: <Badge className="bg-green-500">Ativo</Badge>,
      em_revisao: <Badge className="bg-yellow-500">Em Revisão</Badge>,
      obsoleto: <Badge className="bg-red-500">Obsoleto</Badge>,
    };
    return badges[status] || <Badge>{status}</Badge>;
  };

  const formulariosFiltrados = formularios.filter(f =>
    f.codigo.toLowerCase().includes(search.toLowerCase()) ||
    f.nome.toLowerCase().includes(search.toLowerCase()) ||
    f.tipo.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Carregando formulários...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Controle de Formulários</h1>
        <p className="text-slate-600">Gerencie templates e modelos de documentos do sistema</p>
      </div>

      {/* Barra de Ações */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <Input
            placeholder="Buscar por código, nome ou tipo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => document.getElementById('import-file').click()}
            disabled={importing}
          >
            {importing ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                Importando...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Importar Template
              </>
            )}
          </Button>
          <input
            id="import-file"
            type="file"
            accept=".pdf"
            onChange={handleImportar}
            className="hidden"
          />
          <Button
            onClick={() => navigate('/admin/formularios/novo')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Formulário
          </Button>
        </div>
      </div>

      {/* Lista de Formulários */}
      <div className="grid gap-4">
        {formulariosFiltrados.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 mb-4">
                {search ? 'Nenhum formulário encontrado' : 'Nenhum formulário cadastrado'}
              </p>
              {!search && (
                <Button
                  onClick={() => navigate('/admin/formularios/novo')}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Formulário
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          formulariosFiltrados.map((formulario) => (
            <Card key={formulario.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center">
                        {formulario.logo_url ? (
                          <img
                            src={`${API_URL}${formulario.logo_url}`}
                            alt="Logo"
                            className="w-10 h-10 object-contain"
                          />
                        ) : (
                          <FileText className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-slate-900">
                            {formulario.codigo}
                          </h3>
                          {getStatusBadge(formulario.status)}
                        </div>
                        <p className="text-slate-600">{formulario.nome}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                      <div>
                        <span className="text-slate-500">Tipo:</span>
                        <p className="font-medium">{formulario.tipo}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Revisão:</span>
                        <p className="font-medium">{formulario.revisao_atual}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Revisões:</span>
                        <p className="font-medium">
                          {formulario.historico_revisoes?.length || 0}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Criado em:</span>
                        <p className="font-medium">
                          {new Date(formulario.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>

                    {formulario.descricao && (
                      <p className="text-sm text-slate-600 mt-3 line-clamp-2">
                        {formulario.descricao}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 ml-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/admin/formularios/editar/${formulario.id}`)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(formulario.id, formulario.codigo)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Card de Informação */}
      <Card className="mt-6 bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold mb-1">📋 Sobre o Controle de Formulários</p>
              <p>
                Gerencie todos os templates de documentos do sistema. Ao criar ou editar um
                formulário aqui, ele será automaticamente disponibilizado para uso em todos os
                módulos do sistema que geram documentos em PDF.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ControleFormularios;
