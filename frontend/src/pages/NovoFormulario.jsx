import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Save, ArrowLeft, Upload } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const NovoFormulario = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [tipos, setTipos] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  
  const [formData, setFormData] = useState({
    codigo: '',
    nome: '',
    tipo: '',
    revisao_atual: '00',
    status: 'ativo',
    descricao: '',
    header_config: {
      mostrar_logo: true,
      titulo_documento: 'INSTRUÇÃO DE TRABALHO',
      mostrar_numero: true,
      mostrar_revisao: true,
      mostrar_data: true,
      mostrar_paginacao: true,
      cor_borda: '#000000',
      fonte_titulo: 'Helvetica-Bold',
      tamanho_fonte_titulo: 14
    }
  });

  useEffect(() => {
    carregarTipos();
  }, []);

  const carregarTipos = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/formularios/tipos/lista`);
      setTipos(response.data.tipos);
    } catch (error) {
      console.error('Erro ao carregar tipos:', error);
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
      
      // Preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.codigo || !formData.nome || !formData.tipo) {
      toast.error('Preencha os campos obrigatórios: Código, Nome e Tipo');
      return;
    }

    try {
      setLoading(true);
      
      // Criar formulário
      const response = await axios.post(`${API_URL}/api/formularios/`, formData);
      const formularioId = response.data.id;
      
      // Upload do logo se houver
      if (logoFile) {
        const formDataUpload = new FormData();
        formDataUpload.append('logo', logoFile);
        
        await axios.post(
          `${API_URL}/api/formularios/${formularioId}/logo`,
          formDataUpload,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
      }
      
      toast.success('Formulário criado com sucesso!');
      navigate('/admin/formularios');
    } catch (error) {
      console.error('Erro ao criar formulário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar formulário');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Novo Formulário</h1>
          <p className="text-slate-600">Cadastre um novo template de documento</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/admin/formularios')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          {/* Dados Básicos */}
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Código *</Label>
                  <Input
                    value={formData.codigo}
                    onChange={(e) => handleChange('codigo', e.target.value)}
                    placeholder="Ex: IT02, FO06"
                    required
                  />
                </div>
                <div>
                  <Label>Revisão Atual</Label>
                  <Input
                    value={formData.revisao_atual}
                    onChange={(e) => handleChange('revisao_atual', e.target.value)}
                    placeholder="00"
                  />
                </div>
              </div>

              <div>
                <Label>Nome do Formulário *</Label>
                <Input
                  value={formData.nome}
                  onChange={(e) => handleChange('nome', e.target.value)}
                  placeholder="Ex: Controle de Registros"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Tipo de Documento *</Label>
                  <Select value={formData.tipo} onValueChange={(v) => handleChange('tipo', v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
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
                  <Select value={formData.status} onValueChange={(v) => handleChange('status', v)}>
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
                  value={formData.descricao}
                  onChange={(e) => handleChange('descricao', e.target.value)}
                  rows={3}
                  placeholder="Descreva o propósito deste formulário..."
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
                    <img src={logoPreview} alt="Preview" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-slate-400 text-sm text-center">Sem logo</span>
                  )}
                </div>
                <div className="flex-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('logo-upload').click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Selecionar Logo
                  </Button>
                  <input
                    id="logo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <p className="text-sm text-slate-500 mt-2">
                    Logo que será exibido no cabeçalho dos documentos (PNG, JPG, JPEG)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Configurações de Cabeçalho */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações do Cabeçalho</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Título do Documento</Label>
                <Input
                  value={formData.header_config.titulo_documento}
                  onChange={(e) => handleHeaderConfigChange('titulo_documento', e.target.value)}
                  placeholder="Ex: INSTRUÇÃO DE TRABALHO"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="mostrar_logo"
                    checked={formData.header_config.mostrar_logo}
                    onChange={(e) => handleHeaderConfigChange('mostrar_logo', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="mostrar_logo" className="text-sm">Mostrar Logo</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="mostrar_numero"
                    checked={formData.header_config.mostrar_numero}
                    onChange={(e) => handleHeaderConfigChange('mostrar_numero', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="mostrar_numero" className="text-sm">Mostrar Número</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="mostrar_revisao"
                    checked={formData.header_config.mostrar_revisao}
                    onChange={(e) => handleHeaderConfigChange('mostrar_revisao', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="mostrar_revisao" className="text-sm">Mostrar Revisão</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="mostrar_data"
                    checked={formData.header_config.mostrar_data}
                    onChange={(e) => handleHeaderConfigChange('mostrar_data', e.target.checked)}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="mostrar_data" className="text-sm">Mostrar Data</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Botões */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/formularios')}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={loading}
            >
              <Save className="w-4 h-4 mr-2" />
              {loading ? 'Salvando...' : 'Salvar Formulário'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default NovoFormulario;
