import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Save, ArrowLeft, Upload, Plus, X } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const EditarFormulario = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tipos, setTipos] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [formData, setFormData] = useState(null);
  
  // Estado para nova revisão
  const [novaRevisao, setNovaRevisao] = useState({
    numero_revisao: '',
    responsavel: '',
    descricao_mudanca: '',
    aprovado_por: ''
  });

  useEffect(() => {
    carregarDados();
  }, [id]);

  const carregarDados = async () => {
    try {
      const [formularioRes, tiposRes] = await Promise.all([
        axios.get(`${API_URL}/api/formularios/${id}`),
        axios.get(`${API_URL}/api/formularios/tipos/lista`)
      ]);
      
      setFormData(formularioRes.data);
      setTipos(tiposRes.data.tipos);
      
      if (formularioRes.data.logo_url) {
        setLogoPreview(`${API_URL}${formularioRes.data.logo_url}`);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do formulário');
      navigate('/admin/formularios');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleHeaderConfigChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      header_config: { ...prev.header_config, [field]: value }
    }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Por favor, selecione uma imagem');
        return;
      }
      setLogoFile(file);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadLogo = async () => {
    if (!logoFile) return;

    try {
      const formDataUpload = new FormData();
      formDataUpload.append('logo', logoFile);
      
      await axios.post(
        `${API_URL}/api/formularios/${id}/logo`,
        formDataUpload,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      
      toast.success('Logo atualizado com sucesso!');
      setLogoFile(null);
      carregarDados();
    } catch (error) {
      console.error('Erro ao atualizar logo:', error);
      toast.error('Erro ao atualizar logo');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.codigo || !formData.nome || !formData.tipo) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    try {
      setSaving(true);
      
      await axios.put(`${API_URL}/api/formularios/${id}`, formData);
      
      // Upload do logo se houver
      if (logoFile) {
        await handleUploadLogo();
      }
      
      toast.success('Formulário atualizado com sucesso!');
      navigate('/admin/formularios');
    } catch (error) {
      console.error('Erro ao atualizar formulário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao atualizar formulário');
    } finally {
      setSaving(false);
    }
  };

  const handleAdicionarRevisao = async () => {
    if (!novaRevisao.numero_revisao || !novaRevisao.responsavel || !novaRevisao.descricao_mudanca) {
      toast.error('Preencha todos os campos da revisão');
      return;
    }

    try {
      await axios.post(`${API_URL}/api/formularios/${id}/revisoes`, novaRevisao);
      toast.success('Revisão adicionada com sucesso!');
      
      setNovaRevisao({
        numero_revisao: '',
        responsavel: '',
        descricao_mudanca: '',
        aprovado_por: ''
      });
      
      carregarDados();
    } catch (error) {
      console.error('Erro ao adicionar revisão:', error);
      toast.error('Erro ao adicionar revisão');
    }
  };

  if (loading || !formData) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Carregando dados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Editar Formulário</h1>
          <p className="text-slate-600">{formData.codigo} - {formData.nome}</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/admin/formularios')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
      </div>

      <form onSubmit={handleSubmit}>
        <Tabs defaultValue="basico" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="basico">Dados Básicos</TabsTrigger>
            <TabsTrigger value="config">Configurações</TabsTrigger>
            <TabsTrigger value="conteudo">Editor de Conteúdo</TabsTrigger>
            <TabsTrigger value="revisoes">Revisões</TabsTrigger>
          </TabsList>

          {/* Aba: Dados Básicos */}
          <TabsContent value="basico" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações Básicas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Código *</Label>
                    <Input
                      value={formData.codigo || ''}
                      onChange={(e) => handleChange('codigo', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>Revisão Atual</Label>
                    <Input
                      value={formData.revisao_atual || ''}
                      onChange={(e) => handleChange('revisao_atual', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label>Nome do Formulário *</Label>
                  <Input
                    value={formData.nome || ''}
                    onChange={(e) => handleChange('nome', e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Tipo de Documento *</Label>
                    <Select value={formData.tipo || ''} onValueChange={(v) => handleChange('tipo', v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {tipos.map(tipo => (
                          <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select value={formData.status || ''} onValueChange={(v) => handleChange('status', v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Ativo</SelectItem>
                        <SelectItem value="em_revisao">Em Revisão</SelectItem>
                        <SelectItem value="obsoleto">Obsoleto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Textarea
                    value={formData.descricao || ''}
                    onChange={(e) => handleChange('descricao', e.target.value)}
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Logo */}
            <Card>
              <CardHeader>
                <CardTitle>Logo Marca</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-6">
                  <div className="w-32 h-32 bg-slate-100 border-2 border-slate-300 rounded flex items-center justify-center overflow-hidden">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-slate-400 text-sm text-center">Sem logo</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById('logo-upload').click()}
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {logoFile ? 'Alterar Logo' : 'Selecionar Logo'}
                      </Button>
                      {logoFile && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setLogoFile(null);
                            setLogoPreview(formData.logo_url ? `${API_URL}${formData.logo_url}` : null);
                          }}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <input
                      id="logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="hidden"
                    />
                    <p className="text-sm text-slate-500 mt-2">
                      Logo que será exibido no cabeçalho dos documentos
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Configurações */}
          <TabsContent value="config" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Configurações do Cabeçalho</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Título do Documento</Label>
                  <Input
                    value={formData.header_config?.titulo_documento || ''}
                    onChange={(e) => handleHeaderConfigChange('titulo_documento', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="mostrar_logo"
                      checked={formData.header_config?.mostrar_logo || false}
                      onChange={(e) => handleHeaderConfigChange('mostrar_logo', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="mostrar_logo" className="text-sm">Mostrar Logo</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="mostrar_numero"
                      checked={formData.header_config?.mostrar_numero || false}
                      onChange={(e) => handleHeaderConfigChange('mostrar_numero', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="mostrar_numero" className="text-sm">Mostrar Número</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="mostrar_revisao"
                      checked={formData.header_config?.mostrar_revisao || false}
                      onChange={(e) => handleHeaderConfigChange('mostrar_revisao', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="mostrar_revisao" className="text-sm">Mostrar Revisão</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="mostrar_data"
                      checked={formData.header_config?.mostrar_data || false}
                      onChange={(e) => handleHeaderConfigChange('mostrar_data', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="mostrar_data" className="text-sm">Mostrar Data</Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Editor de Conteúdo */}
          <TabsContent value="conteudo" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Conteúdo do Formulário</CardTitle>
                <p className="text-sm text-slate-500">Configure as seções e campos que aparecerão no formulário</p>
              </CardHeader>
              <CardContent className="space-y-6">
                {formData.conteudo_secoes && formData.conteudo_secoes.length > 0 ? (
                  <div className="space-y-4">
                    {formData.conteudo_secoes
                      .sort((a, b) => a.ordem - b.ordem)
                      .map((secao, secaoIndex) => (
                      <Card key={secaoIndex} className="border-2">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <Input
                              value={secao.titulo}
                              onChange={(e) => {
                                const novasSecoes = [...formData.conteudo_secoes];
                                novasSecoes[secaoIndex].titulo = e.target.value;
                                handleChange('conteudo_secoes', novasSecoes);
                              }}
                              className="font-semibold text-lg flex-1 mr-2"
                              placeholder="Título da Seção"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const novasSecoes = [...formData.conteudo_secoes];
                                  novasSecoes[secaoIndex].campos.push({
                                    tipo: 'texto',
                                    label: 'Novo Campo',
                                    valor_padrao: '',
                                    obrigatorio: false,
                                    largura: '50%'
                                  });
                                  handleChange('conteudo_secoes', novasSecoes);
                                }}
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Campo
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const novasSecoes = formData.conteudo_secoes.filter((_, i) => i !== secaoIndex);
                                  handleChange('conteudo_secoes', novasSecoes);
                                }}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          <div className="space-y-2 pl-4 border-l-2">
                            {secao.campos.map((campo, campoIndex) => (
                              <div key={campoIndex} className="flex gap-2 items-start bg-slate-50 p-3 rounded">
                                <div className="flex-1 grid grid-cols-2 gap-2">
                                  <div>
                                    <Label className="text-xs">Label do Campo</Label>
                                    <Input
                                      value={campo.label}
                                      onChange={(e) => {
                                        const novasSecoes = [...formData.conteudo_secoes];
                                        novasSecoes[secaoIndex].campos[campoIndex].label = e.target.value;
                                        handleChange('conteudo_secoes', novasSecoes);
                                      }}
                                      placeholder="Ex: Nome Completo"
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                  <div>
                                    <Label className="text-xs">Valor Padrão</Label>
                                    <Input
                                      value={campo.valor_padrao || ''}
                                      onChange={(e) => {
                                        const novasSecoes = [...formData.conteudo_secoes];
                                        novasSecoes[secaoIndex].campos[campoIndex].valor_padrao = e.target.value;
                                        handleChange('conteudo_secoes', novasSecoes);
                                      }}
                                      placeholder="Opcional"
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    const novasSecoes = [...formData.conteudo_secoes];
                                    novasSecoes[secaoIndex].campos = novasSecoes[secaoIndex].campos.filter((_, i) => i !== campoIndex);
                                    handleChange('conteudo_secoes', novasSecoes);
                                  }}
                                  className="mt-5"
                                >
                                  <X className="w-4 h-4 text-red-500" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const novasSecoes = [...(formData.conteudo_secoes || [])];
                        novasSecoes.push({
                          titulo: 'Nova Seção',
                          campos: [],
                          ordem: novasSecoes.length
                        });
                        handleChange('conteudo_secoes', novasSecoes);
                      }}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Seção
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 mb-4">Nenhum conteúdo definido</p>
                    <Button
                      type="button"
                      onClick={() => {
                        handleChange('conteudo_secoes', [
                          {
                            titulo: 'Seção 1',
                            campos: [
                              { tipo: 'texto', label: 'Campo 1', valor_padrao: '', obrigatorio: false, largura: '50%' }
                            ],
                            ordem: 0
                          }
                        ]);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Criar Primeira Seção
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Revisões */}
          <TabsContent value="revisoes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Histórico de Revisões</CardTitle>
              </CardHeader>
              <CardContent>
                {formData.historico_revisoes && formData.historico_revisoes.length > 0 ? (
                  <div className="space-y-3">
                    {formData.historico_revisoes.map((rev, index) => (
                      <div key={index} className="p-4 bg-slate-50 rounded border">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="font-semibold">Revisão {rev.numero_revisao}</span>
                            <span className="text-sm text-slate-500 ml-2">
                              {new Date(rev.data_revisao).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 mb-1">{rev.descricao_mudanca}</p>
                        <div className="text-xs text-slate-500">
                          <span>Elaborado por: {rev.responsavel}</span>
                          {rev.aprovado_por && <span className="ml-4">Aprovado por: {rev.aprovado_por}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-center py-4">Nenhuma revisão registrada</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Adicionar Nova Revisão</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Número da Revisão *</Label>
                    <Input
                      value={novaRevisao.numero_revisao}
                      onChange={(e) => setNovaRevisao({...novaRevisao, numero_revisao: e.target.value})}
                      placeholder="Ex: 01"
                    />
                  </div>
                  <div>
                    <Label>Responsável *</Label>
                    <Input
                      value={novaRevisao.responsavel}
                      onChange={(e) => setNovaRevisao({...novaRevisao, responsavel: e.target.value})}
                      placeholder="Nome do responsável"
                    />
                  </div>
                </div>

                <div>
                  <Label>Descrição da Mudança *</Label>
                  <Textarea
                    value={novaRevisao.descricao_mudanca}
                    onChange={(e) => setNovaRevisao({...novaRevisao, descricao_mudanca: e.target.value})}
                    rows={2}
                    placeholder="Descreva as alterações realizadas..."
                  />
                </div>

                <div>
                  <Label>Aprovado por</Label>
                  <Input
                    value={novaRevisao.aprovado_por}
                    onChange={(e) => setNovaRevisao({...novaRevisao, aprovado_por: e.target.value})}
                    placeholder="Nome do aprovador"
                  />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAdicionarRevisao}
                  className="w-full"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Revisão
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Botões */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/formularios')}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={saving}
            >
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </Tabs>
      </form>
    </div>
  );
};

export default EditarFormulario;
