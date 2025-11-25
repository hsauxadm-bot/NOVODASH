import { useEffect, useState, useMemo, useCallback } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Search, Building, Home, Factory, Upload, FileText, Edit, CheckCircle, DollarSign, MapPin, Trash2, Grid, List, ArrowUpDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const tipoIcons = {
  residencial: Home,
  comercial: Building,
  industrial: Factory
};

const tipoColors = {
  residencial: 'bg-blue-100 text-blue-800',
  comercial: 'bg-purple-100 text-purple-800',
  industrial: 'bg-orange-100 text-orange-800'
};

const Clientes = () => {
  const [clientes, setClientes] = useState([]);
  const [filteredClientes, setFilteredClientes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Função para formatar valores em Real Brasileiro (otimizada com useCallback)
  const formatarMoeda = useCallback((valor) => {
    if (!valor || valor === '' || valor === null) return 'R$ 0,00';
    const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(numero);
  }, []);

  // Função para formatar valor enquanto digita (input de moeda) - otimizada
  const formatarMoedaInput = useCallback((valor) => {
    // Se já é um número, formata direto
    if (typeof valor === 'number') {
      return valor.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }
    
    // Remove tudo que não é número
    const numeros = String(valor).replace(/\D/g, '');
    
    if (!numeros) return '';
    
    // Converte para número (em centavos) e formata
    const numero = parseFloat(numeros) / 100;
    
    return numero.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }, []);

  // Função para converter valor formatado de volta para número - otimizada
  const desformatarMoeda = useCallback((valorFormatado) => {
    if (!valorFormatado) return '';
    const numero = String(valorFormatado).replace(/\./g, '').replace(',', '.');
    return parseFloat(numero);
  }, []);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importPdfDialogOpen, setImportPdfDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedPdfFile, setSelectedPdfFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importingPdf, setImportingPdf] = useState(false);
  const [pdfData, setPdfData] = useState(null);
  
  const initialFormData = {
    bic: '',
    nome: '',
    nome_fantasia: '',
    cnpj_cpf: '',
    os: '',
    equipe_id: '',
    cep: '',
    logradouro: '',
    numero: '',
    bairro: '',
    cidade: '',
    email: '',
    telefone: '',
    ponto_focal: '',
    valor_orcado: '',
    geolocalizacao: '',
    quantidade_cilindros: '',
    quantidade_tubulacao_estimada: '',
    consultor_comercial: '',
    data_prevista_inicio: ''
  };
  
  const [equipes, setEquipes] = useState([]);
  
  const [formData, setFormData] = useState(initialFormData);
  
  const [editingCliente, setEditingCliente] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  // Novos estados para seleção e visualização
  const [selectedClientes, setSelectedClientes] = useState([]);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' ou 'list'
  const [sortBy, setSortBy] = useState('recente'); // 'numero', 'alfabetica', 'cidade', 'recente'

  useEffect(() => {
    fetchClientes();
    fetchEquipes();
  }, []);

  const fetchEquipes = async () => {
    try {
      const response = await axios.get(`${API}/equipes`);
      setEquipes(response.data);
    } catch (error) {
      console.error('Error fetching equipes:', error);
    }
  };

  useEffect(() => {
    let filtered = clientes;
    
    if (search) {
      filtered = clientes.filter(cliente => 
        cliente.nome.toLowerCase().includes(search.toLowerCase()) ||
        cliente.email?.toLowerCase().includes(search.toLowerCase()) ||
        cliente.telefone.includes(search) ||
        cliente.endereco.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    // Aplicar ordenação
    const sorted = sortClientes(filtered);
    setFilteredClientes(sorted);
  }, [search, clientes, sortBy]);

  const fetchClientes = async () => {
    try {
      const response = await axios.get(`${API}/clientes`);
      setClientes(response.data);
      setFilteredClientes(response.data);
    } catch (error) {
      console.error('Error fetching clientes:', error);
      toast.error('Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCliente = async (clienteId) => {
    if (!window.confirm('Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita.')) {
      return;
    }
    
    try {
      await axios.delete(`${API}/clientes/${clienteId}`);
      toast.success('Cliente excluído com sucesso!');
      await fetchClientes();
      setSelectedClientes(selectedClientes.filter(id => id !== clienteId));
    } catch (error) {
      console.error('Erro ao excluir cliente:', error);
      toast.error('Erro ao excluir cliente');
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedClientes.length === 0) {
      toast.error('Nenhum cliente selecionado');
      return;
    }
    
    if (!window.confirm(`Tem certeza que deseja excluir ${selectedClientes.length} cliente(s)? Esta ação não pode ser desfeita.`)) {
      return;
    }
    
    try {
      await axios.post(`${API}/clientes/excluir-multiplos`, selectedClientes);
      toast.success(`${selectedClientes.length} cliente(s) excluído(s) com sucesso!`);
      setSelectedClientes([]);
      await fetchClientes();
    } catch (error) {
      console.error('Erro ao excluir clientes:', error);
      toast.error('Erro ao excluir clientes');
    }
  };

  const handleSelectCliente = (clienteId) => {
    if (selectedClientes.includes(clienteId)) {
      setSelectedClientes(selectedClientes.filter(id => id !== clienteId));
    } else {
      setSelectedClientes([...selectedClientes, clienteId]);
    }
  };

  const handleSelectAll = () => {
    if (selectedClientes.length === filteredClientes.length) {
      setSelectedClientes([]);
    } else {
      setSelectedClientes(filteredClientes.map(c => c.id));
    }
  };

  const sortClientes = (clientesList) => {
    const sorted = [...clientesList];
    
    switch (sortBy) {
      case 'numero':
        return sorted.sort((a, b) => (a.numero_cliente || 0) - (b.numero_cliente || 0));
      case 'alfabetica':
        return sorted.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
      case 'cidade':
        return sorted.sort((a, b) => (a.cidade || '').localeCompare(b.cidade || ''));
      case 'recente':
      default:
        return sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
  };


  const handleCreateCliente = async (e) => {
    e.preventDefault();
    
    try {
      // Converter strings vazias em null para campos numéricos
      const payload = {
        ...formData,
        valor_orcado: formData.valor_orcado === '' ? null : formData.valor_orcado,
        quantidade_cilindros: formData.quantidade_cilindros === '' ? null : formData.quantidade_cilindros,
        quantidade_tubulacao_estimada: formData.quantidade_tubulacao_estimada === '' ? null : formData.quantidade_tubulacao_estimada
      };
      
      await axios.post(`${API}/clientes`, payload);
      
      toast.success('Cliente criado com sucesso!');
      setDialogOpen(false);
      setFormData(initialFormData);
      
      fetchClientes();
    } catch (error) {
      console.error('Error creating cliente:', error);
      toast.error('Erro ao criar cliente');
    }
  };

  const buscarCEP = async (cep) => {
    // Remover caracteres não numéricos
    const cepLimpo = cep?.replace(/\D/g, '') || '';
    
    if (cepLimpo.length !== 8) {
      return;
    }
    
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await response.json();
      
      if (data.erro) {
        toast.error('CEP não encontrado');
        return;
      }
      
      setFormData(prev => ({
        ...prev,
        logradouro: data.logradouro || '',
        bairro: data.bairro || '',
        cidade: data.localidade || '',
        cep: cep
      }));
      
      toast.success('Endereço encontrado pelo CEP!');
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
    }
  };

  const buscarEnderecoPorGeo = async (geolocalizacao) => {
    // Formato esperado: "-16.442570935541184, -39.07728506068524"
    const coords = geolocalizacao?.split(',').map(c => c.trim());
    
    if (!coords || coords.length !== 2) {
      return;
    }
    
    const [lat, lng] = coords;
    
    // Validar se são números válidos
    if (isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))) {
      return;
    }
    
    try {
      // Usando Nominatim (OpenStreetMap) para geocoding reverso
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=pt-BR`,
        {
          headers: {
            'User-Agent': 'GasTechApp/1.0'
          }
        }
      );
      const data = await response.json();
      
      if (data.address) {
        const address = data.address;
        setFormData(prev => ({
          ...prev,
          logradouro: address.road || address.street || '',
          numero: address.house_number || '',
          bairro: address.suburb || address.neighbourhood || '',
          cidade: address.city || address.town || address.municipality || '',
          cep: address.postcode?.replace(/\D/g, '') || ''
        }));
        
        toast.success('Endereço encontrado pela geolocalização!');
      }
    } catch (error) {
      console.error('Erro ao buscar endereço por geolocalização:', error);
    }
  };

  const handleEditCliente = (cliente) => {
    setEditingCliente(cliente);
    setFormData({
      bic: cliente.bic || '',
      nome: cliente.nome || '',
      nome_fantasia: cliente.nome_fantasia || '',
      cnpj_cpf: cliente.cnpj_cpf || '',
      os: cliente.os || '',
      equipe_id: cliente.equipe_id || '',
      cep: cliente.cep || '',
      logradouro: cliente.logradouro || '',
      numero: cliente.numero || '',
      bairro: cliente.bairro || '',
      cidade: cliente.cidade || '',
      email: cliente.email || '',
      telefone: cliente.telefone || '',
      ponto_focal: cliente.ponto_focal || '',
      valor_orcado: cliente.valor_orcado || '',
      geolocalizacao: '',
      quantidade_cilindros: cliente.quantidade_cilindros || '',
      quantidade_tubulacao_estimada: cliente.quantidade_tubulacao_estimada || '',
      consultor_comercial: cliente.consultor_comercial || '',
      data_prevista_inicio: cliente.data_prevista_inicio || ''
    });
    setEditDialogOpen(true);
  };

  const handleUpdateCliente = async (e) => {
    e.preventDefault();
    
    try {
      // Converter strings vazias em null para campos numéricos
      const payload = {
        ...formData,
        valor_orcado: formData.valor_orcado === '' ? null : formData.valor_orcado,
        quantidade_cilindros: formData.quantidade_cilindros === '' ? null : formData.quantidade_cilindros,
        quantidade_tubulacao_estimada: formData.quantidade_tubulacao_estimada === '' ? null : formData.quantidade_tubulacao_estimada
      };
      
      await axios.put(`${API}/clientes/${editingCliente.id}`, payload);
      
      toast.success('Cliente atualizado com sucesso!');
      setEditDialogOpen(false);
      setEditingCliente(null);
      setFormData(initialFormData);
      
      fetchClientes();
    } catch (error) {
      console.error('Error updating cliente:', error);
      toast.error('Erro ao atualizar cliente');
    }
  };

  const handleAtivarOS = async (clienteId) => {
    try {
      await axios.post(`${API}/clientes/${clienteId}/ativar-os`);
      toast.success('OS ativada com sucesso! Cliente adicionado ao Dashboard de Obras.');
      fetchClientes();
    } catch (error) {
      console.error('Error ativando OS:', error);
      toast.error(error.response?.data?.detail || 'Erro ao ativar OS');
    }
  };


  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (!file.name.endsWith('.xlsx')) {
        toast.error('Por favor, selecione um arquivo .xlsx');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleImportClientes = async () => {
    if (!selectedFile) {
      toast.error('Por favor, selecione um arquivo');
      return;
    }

    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post(`${API}/importar-clientes-xlsx`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success(`Importação concluída! ${response.data.clientes_importados} clientes e ${response.data.obras_importadas} obras importadas.`);
      setImportDialogOpen(false);
      setSelectedFile(null);
      
      // Recarregar clientes
      fetchClientes();
    } catch (error) {
      console.error('Erro na importação:', error);
      toast.error(error.response?.data?.detail || 'Erro ao importar arquivo');
    } finally {
      setImporting(false);
    }
  };

  const handlePdfFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (!file.name.endsWith('.pdf')) {
        toast.error('Por favor, selecione um arquivo .pdf');
        return;
      }
      setSelectedPdfFile(file);
      setPdfData(null); // Limpar dados anteriores
    }
  };

  const handleProcessPdf = async () => {
    if (!selectedPdfFile) {
      toast.error('Por favor, selecione um arquivo PDF');
      return;
    }

    setImportingPdf(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedPdfFile);

      const response = await axios.post(`${API}/importar-cliente-pdf`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setPdfData(response.data.cliente);
      toast.success('PDF processado com sucesso! Revise os dados e confirme.');
    } catch (error) {
      console.error('Erro ao processar PDF:', error);
      toast.error(error.response?.data?.detail || 'Erro ao processar PDF');
    } finally {
      setImportingPdf(false);
    }
  };

  const handleConfirmPdfImport = async () => {
    if (!pdfData) {
      toast.error('Nenhum dado para importar');
      return;
    }

    try {
      // Separar endereço em componentes se possível
      const enderecoPartes = pdfData.endereco ? pdfData.endereco.split(',') : [];
      
      // Criar cliente com os dados extraídos do PDF
      const clientePayload = {
        nome: pdfData.razao_social || '',
        telefone: pdfData.telefone || '(00) 00000-0000'
      };
      
      // Adicionar apenas campos não vazios
      if (pdfData.bic) clientePayload.bic = pdfData.bic;
      if (pdfData.nome_fantasia) clientePayload.nome_fantasia = pdfData.nome_fantasia;
      if (pdfData.cnpj) clientePayload.cnpj_cpf = pdfData.cnpj;
      if (pdfData.cep) clientePayload.cep = pdfData.cep;
      if (pdfData.logradouro) clientePayload.logradouro = pdfData.logradouro;
      if (pdfData.numero) clientePayload.numero = pdfData.numero;
      if (pdfData.bairro) clientePayload.bairro = pdfData.bairro;
      if (pdfData.cidade) clientePayload.cidade = pdfData.cidade;
      if (pdfData.email) clientePayload.email = pdfData.email;
      if (pdfData.geolocalizacao) clientePayload.geolocalizacao = pdfData.geolocalizacao;
      if (pdfData.consultor) clientePayload.consultor_comercial = pdfData.consultor;
      if (pdfData.data_prevista_inicio) clientePayload.data_prevista_inicio = pdfData.data_prevista_inicio;

      await axios.post(`${API}/clientes`, clientePayload);
      
      toast.success('Cliente importado do PDF com sucesso!');
      setImportPdfDialogOpen(false);
      setSelectedPdfFile(null);
      setPdfData(null);
      
      // Recarregar clientes
      fetchClientes();
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar cliente');
    }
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="clientes-page-title">Clientes</h1>
          <p className="text-slate-600 mt-1">Gerencie sua base de clientes</p>
        </div>
        
        <Button 
          onClick={() => setImportPdfDialogOpen(true)}
          variant="outline"
          className="border-red-600 text-red-600 hover:bg-red-50"
          data-testid="btn-importar-pdf"
        >
          <FileText className="mr-2 h-4 w-4" />
          Importar PDF
        </Button>
        
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setFormData(initialFormData);
        }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700" data-testid="add-cliente-button">
              <Plus className="mr-2 h-4 w-4" />
              Novo Cliente
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Cliente</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateCliente} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
              {/* CAMPOS PRINCIPAIS NO TOPO */}
              <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                <h3 className="text-sm font-semibold text-blue-900 mb-3">📋 Dados Principais</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nome">Razão Social / Nome *</Label>
                    <Input
                      id="nome"
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Nome do cliente"
                      required
                      className="font-semibold"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nome_fantasia">Nome Fantasia</Label>
                    <Input
                      id="nome_fantasia"
                      value={formData.nome_fantasia}
                      onChange={(e) => setFormData({...formData, nome_fantasia: e.target.value})}
                      placeholder="Nome fantasia"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-3">
                  <div>
                    <Label htmlFor="cnpj_cpf">CNPJ/CPF</Label>
                    <Input
                      id="cnpj_cpf"
                      value={formData.cnpj_cpf}
                      onChange={(e) => setFormData({...formData, cnpj_cpf: e.target.value})}
                      placeholder="00.000.000/0000-00"
                      className="font-semibold"
                    />
                  </div>
                  <div>
                    <Label htmlFor="os">Número OS</Label>
                    <Input
                      id="os"
                      value={formData.os}
                      onChange={(e) => setFormData({...formData, os: e.target.value})}
                      placeholder="000000"
                      maxLength="6"
                      className="font-semibold"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bic">BIC</Label>
                    <Input
                      id="bic"
                      value={formData.bic}
                      onChange={(e) => setFormData({...formData, bic: e.target.value})}
                      placeholder="2510295257.01"
                      className="font-semibold"
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <Label htmlFor="equipe_id">Equipe Responsável</Label>
                  <select
                    id="equipe_id"
                    value={formData.equipe_id}
                    onChange={(e) => setFormData({...formData, equipe_id: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  >
                    <option value="">Selecione uma equipe</option>
                    {equipes.map((equipe) => (
                      <option key={equipe.id} value={equipe.id}>
                        {equipe.tecnicos?.map(t => t.nome).join(' + ') || equipe.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ENDEREÇO */}
              <div className="pt-2">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">📍 Endereço</h3>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="cep">CEP</Label>
                  <Input
                    id="cep"
                    value={formData.cep}
                    onChange={(e) => setFormData({...formData, cep: e.target.value})}
                    onBlur={(e) => buscarCEP(e.target.value)}
                    placeholder="00000-000"
                    maxLength="9"
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="logradouro">Logradouro</Label>
                  <Input
                    id="logradouro"
                    value={formData.logradouro}
                    onChange={(e) => setFormData({...formData, logradouro: e.target.value})}
                    placeholder="Rua, Av, etc"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="numero">Número</Label>
                  <Input
                    id="numero"
                    value={formData.numero}
                    onChange={(e) => setFormData({...formData, numero: e.target.value})}
                    placeholder="123"
                  />
                </div>
                <div>
                  <Label htmlFor="bairro">Bairro</Label>
                  <Input
                    id="bairro"
                    value={formData.bairro}
                    onChange={(e) => setFormData({...formData, bairro: e.target.value})}
                    placeholder="Bairro"
                  />
                </div>
                <div>
                  <Label htmlFor="cidade">Cidade</Label>
                  <Input
                    id="cidade"
                    value={formData.cidade}
                    onChange={(e) => setFormData({...formData, cidade: e.target.value})}
                    placeholder="Cidade"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="email@exemplo.com"
                  />
                </div>
                <div>
                  <Label htmlFor="telefone">Telefone *</Label>
                  <Input
                    id="telefone"
                    value={formData.telefone}
                    onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    placeholder="(11) 99999-9999"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="ponto_focal">Ponto Focal</Label>
                <Input
                  id="ponto_focal"
                  value={formData.ponto_focal}
                  onChange={(e) => setFormData({...formData, ponto_focal: e.target.value})}
                  placeholder="Nome do contato principal"
                />
              </div>

              <div>
                <Label htmlFor="valor_orcado">Valor Orçado (R$)</Label>
                <Input
                  id="valor_orcado"
                  type="number"
                  step="0.01"
                  value={formData.valor_orcado}
                  onChange={(e) => setFormData({...formData, valor_orcado: e.target.value})}
                  placeholder="0.00"
                />
              </div>

              <div>
                <Label htmlFor="geolocalizacao">Geolocalização</Label>
                <Input
                  id="geolocalizacao"
                  value={formData.geolocalizacao}
                  onChange={(e) => setFormData({...formData, geolocalizacao: e.target.value})}
                  onBlur={(e) => buscarEnderecoPorGeo(e.target.value)}
                  placeholder="-16.442570935541184, -39.07728506068524"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Preencha para buscar endereço automaticamente
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quantidade_cilindros">Quantidade de Cilindros</Label>
                  <Input
                    id="quantidade_cilindros"
                    type="number"
                    value={formData.quantidade_cilindros}
                    onChange={(e) => setFormData({...formData, quantidade_cilindros: e.target.value})}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label htmlFor="quantidade_tubulacao_estimada">Tubulação Estimada (m)</Label>
                  <Input
                    id="quantidade_tubulacao_estimada"
                    type="number"
                    step="0.01"
                    value={formData.quantidade_tubulacao_estimada}
                    onChange={(e) => setFormData({...formData, quantidade_tubulacao_estimada: e.target.value})}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="consultor_comercial">Consultor Comercial</Label>
                  <Input
                    id="consultor_comercial"
                    value={formData.consultor_comercial}
                    onChange={(e) => setFormData({...formData, consultor_comercial: e.target.value})}
                    placeholder="Nome do consultor"
                  />
                </div>
                <div>
                  <Label htmlFor="data_prevista_inicio">Data Prevista Início Consumo</Label>
                  <Input
                    id="data_prevista_inicio"
                    type="date"
                    value={formData.data_prevista_inicio}
                    onChange={(e) => setFormData({...formData, data_prevista_inicio: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  Criar Cliente
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

        {/* Modal de Edição */}
        <Dialog open={editDialogOpen} onOpenChange={(open) => {
          setEditDialogOpen(open);
          if (!open) {
            setFormData(initialFormData);
            setEditingCliente(null);
          }
        }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar Cliente</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateCliente} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
              {/* CAMPOS PRINCIPAIS NO TOPO */}
              <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-200">
                <h3 className="text-sm font-semibold text-blue-900 mb-3">📋 Dados Principais</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-nome">Razão Social / Nome *</Label>
                    <Input
                      id="edit-nome"
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Nome do cliente"
                      required
                      className={`font-semibold ${!formData.nome ? 'placeholder:text-gray-300' : ''}`}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-nome_fantasia">Nome Fantasia</Label>
                    <Input
                      id="edit-nome_fantasia"
                      value={formData.nome_fantasia}
                      onChange={(e) => setFormData({...formData, nome_fantasia: e.target.value})}
                      placeholder="Nome fantasia"
                      className={!formData.nome_fantasia ? 'placeholder:text-gray-300' : ''}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-3">
                  <div>
                    <Label htmlFor="edit-cnpj_cpf">CNPJ/CPF</Label>
                    <Input
                      id="edit-cnpj_cpf"
                      value={formData.cnpj_cpf}
                      onChange={(e) => setFormData({...formData, cnpj_cpf: e.target.value})}
                      placeholder="00.000.000/0000-00"
                      className={`font-semibold ${!formData.cnpj_cpf ? 'placeholder:text-gray-300' : ''}`}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-os">Número OS</Label>
                    <Input
                      id="edit-os"
                      value={formData.os}
                      onChange={(e) => setFormData({...formData, os: e.target.value})}
                      placeholder="000000"
                      maxLength="6"
                      className={`font-semibold ${!formData.os ? 'placeholder:text-gray-300' : ''}`}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-bic">BIC</Label>
                    <Input
                      id="edit-bic"
                      value={formData.bic}
                      onChange={(e) => setFormData({...formData, bic: e.target.value})}
                      placeholder="2510295257.01"
                      className={`font-semibold ${!formData.bic ? 'placeholder:text-gray-300' : ''}`}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <Label htmlFor="edit-equipe_id">Equipe Responsável</Label>
                  <select
                    id="edit-equipe_id"
                    value={formData.equipe_id}
                    onChange={(e) => setFormData({...formData, equipe_id: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  >
                    <option value="">Selecione uma equipe</option>
                    {equipes.map((equipe) => (
                      <option key={equipe.id} value={equipe.id}>
                        {equipe.tecnicos?.map(t => t.nome).join(' + ') || equipe.email}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ENDEREÇO */}
              <div className="pt-2">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">📍 Endereço</h3>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="edit-cep">CEP</Label>
                  <Input
                    id="edit-cep"
                    value={formData.cep}
                    onChange={(e) => setFormData({...formData, cep: e.target.value})}
                    onBlur={(e) => buscarCEP(e.target.value)}
                    placeholder="00.000-000"
                    maxLength="10"
                    className={!formData.cep ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="edit-logradouro">Logradouro</Label>
                  <Input
                    id="edit-logradouro"
                    value={formData.logradouro}
                    onChange={(e) => setFormData({...formData, logradouro: e.target.value})}
                    placeholder="Rua, Avenida, Travessa..."
                    className={!formData.logradouro ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="edit-numero">Número</Label>
                  <Input
                    id="edit-numero"
                    value={formData.numero}
                    onChange={(e) => setFormData({...formData, numero: e.target.value})}
                    placeholder="123"
                    className={!formData.numero ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-bairro">Bairro</Label>
                  <Input
                    id="edit-bairro"
                    value={formData.bairro}
                    onChange={(e) => setFormData({...formData, bairro: e.target.value})}
                    placeholder="Nome do bairro"
                    className={!formData.bairro ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-cidade">Cidade</Label>
                  <Input
                    id="edit-cidade"
                    value={formData.cidade}
                    onChange={(e) => setFormData({...formData, cidade: e.target.value})}
                    placeholder="Nome da cidade"
                    className={!formData.cidade ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-email">E-mail</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="email@exemplo.com"
                    className={!formData.email ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-telefone">Telefone *</Label>
                  <Input
                    id="edit-telefone"
                    value={formData.telefone}
                    onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    placeholder="(00) 00000-0000"
                    required
                    className={!formData.telefone ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="edit-ponto_focal">Ponto Focal</Label>
                <Input
                  id="edit-ponto_focal"
                  value={formData.ponto_focal}
                  onChange={(e) => setFormData({...formData, ponto_focal: e.target.value})}
                  placeholder="Nome do contato principal"
                  className={!formData.ponto_focal ? 'placeholder:text-gray-300' : ''}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-os">Número OS (6 dígitos)</Label>
                  <Input
                    id="edit-os"
                    value={formData.os}
                    onChange={(e) => setFormData({...formData, os: e.target.value})}
                    placeholder="000000"
                    maxLength="6"
                    className={!formData.os ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-valor_orcado">Valor Orçado (R$)</Label>
                  <Input
                    id="edit-valor_orcado"
                    type="number"
                    step="0.01"
                    value={formData.valor_orcado}
                    onChange={(e) => setFormData({...formData, valor_orcado: e.target.value})}
                    placeholder="0.00"
                    className={!formData.valor_orcado ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="edit-geolocalizacao">Geolocalização</Label>
                <Input
                  id="edit-geolocalizacao"
                  value={formData.geolocalizacao}
                  onChange={(e) => setFormData({...formData, geolocalizacao: e.target.value})}
                  onBlur={(e) => buscarEnderecoPorGeo(e.target.value)}
                  placeholder="-00.0000000000, -00.000000000000000"
                  className={!formData.geolocalizacao ? 'placeholder:text-gray-300' : ''}
                />
                <p className="text-xs text-slate-500 mt-1">
                  Preencha para buscar endereço automaticamente
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-quantidade_cilindros">Quantidade de Cilindros</Label>
                  <Input
                    id="edit-quantidade_cilindros"
                    type="number"
                    value={formData.quantidade_cilindros}
                    onChange={(e) => setFormData({...formData, quantidade_cilindros: e.target.value})}
                    placeholder="0"
                    className={!formData.quantidade_cilindros ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-quantidade_tubulacao_estimada">Tubulação Estimada (m)</Label>
                  <Input
                    id="edit-quantidade_tubulacao_estimada"
                    type="number"
                    step="0.01"
                    value={formData.quantidade_tubulacao_estimada}
                    onChange={(e) => setFormData({...formData, quantidade_tubulacao_estimada: e.target.value})}
                    placeholder="0.00"
                    className={!formData.quantidade_tubulacao_estimada ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-consultor_comercial">Consultor Comercial</Label>
                  <Input
                    id="edit-consultor_comercial"
                    value={formData.consultor_comercial}
                    onChange={(e) => setFormData({...formData, consultor_comercial: e.target.value})}
                    placeholder="Nome do consultor"
                    className={!formData.consultor_comercial ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-data_prevista_inicio">Data Prevista Início Consumo</Label>
                  <Input
                    id="edit-data_prevista_inicio"
                    type="date"
                    value={formData.data_prevista_inicio}
                    onChange={(e) => setFormData({...formData, data_prevista_inicio: e.target.value})}
                    className={!formData.data_prevista_inicio ? 'placeholder:text-gray-300' : ''}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => {
                  setEditDialogOpen(false);
                  setEditingCliente(null);
                }}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  Atualizar Cliente
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>


      {/* Controles de Ação */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            title={viewMode === 'grid' ? 'Mudar para lista' : 'Mudar para grade'}
          >
            {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
          </Button>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md text-sm"
          >
            <option value="recente">Mais recentes</option>
            <option value="alfabetica">Ordem alfabética</option>
            <option value="numero">Número do cliente</option>
            <option value="cidade">Cidade</option>
          </select>
        </div>
        
        {selectedClientes.length > 0 && (
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteSelected}
            className="ml-auto"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir {selectedClientes.length} selecionado(s)
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
        <Input
          type="text"
          placeholder="Buscar por nome, email, telefone ou endereço..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          data-testid="cliente-search-input"
        />
      </div>

      {/* Clientes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClientes.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="pt-6 text-center text-slate-500">
              <p>Nenhum cliente encontrado</p>
            </CardContent>
          </Card>
        ) : (
          filteredClientes.map((cliente) => {
            const tipo = cliente.tipo || 'comercial';
            const IconComponent = tipoIcons[tipo];
            return (
              <Card key={cliente.id} className="hover:shadow-lg transition-shadow relative" data-testid={`cliente-card-${cliente.id}`}>
                <CardContent className="pt-6">
                  <div className="absolute top-3 left-3">
                    <input
                      type="checkbox"
                      checked={selectedClientes.includes(cliente.id)}
                      onChange={() => handleSelectCliente(cliente.id)}
                      className="w-4 h-4 text-blue-600 rounded"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="flex items-start justify-between mb-3 ml-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <IconComponent className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{cliente.nome}</h3>
                        {cliente.numero_cliente && (
                          <p className="text-xs text-slate-500">Cliente #{cliente.numero_cliente}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {cliente.tipo && (
                        <Badge className={tipoColors[tipo]}>
                          {tipo}
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCliente(cliente.id);
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                        title="Excluir cliente"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm text-slate-600">
                    {cliente.email && (
                      <p className="truncate">{cliente.email}</p>
                    )}
                    <p>{cliente.telefone}</p>
                    {(cliente.logradouro || cliente.endereco) && (
                      <p className="text-xs text-slate-500">
                        {cliente.logradouro 
                          ? `${cliente.logradouro}${cliente.numero ? ', ' + cliente.numero : ''}${cliente.bairro ? ' - ' + cliente.bairro : ''}${cliente.cidade ? ', ' + cliente.cidade : ''}`
                          : cliente.endereco
                        }
                      </p>
                    )}
                    
                    {cliente.os && (
                      <div className="flex items-center space-x-1 text-xs">
                        <span className="font-semibold">OS:</span>
                        <span>{cliente.os}</span>
                        {cliente.os_ativada && (
                          <CheckCircle className="h-3 w-3 text-green-600 ml-1" />
                        )}
                      </div>
                    )}
                    
                    {cliente.equipe_nome && (
                      <div className="flex items-center space-x-1 text-xs bg-blue-50 p-1 rounded">
                        <span className="font-semibold">Equipe:</span>
                        <span>{cliente.equipe_nome}</span>
                      </div>
                    )}
                    
                    {cliente.valor_orcado && (
                      <div className="flex items-center space-x-1 text-xs">
                        <DollarSign className="h-3 w-3" />
                        <span>{formatarMoeda(cliente.valor_orcado)}</span>
                      </div>
                    )}
                    
                    {cliente.geolocalizacao && (
                      <div className="flex items-center space-x-1 text-xs">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate">{cliente.geolocalizacao}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2 mt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditCliente(cliente)}
                      className="flex-1"
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Editar
                    </Button>
                    {!cliente.os_ativada && cliente.os && (
                      <Button
                        size="sm"
                        onClick={() => handleAtivarOS(cliente.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Ativar OS
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Modal de Importação PDF */}
      <Dialog open={importPdfDialogOpen} onOpenChange={setImportPdfDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Importar Cliente de PDF (RG-CO.22.03)</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm text-slate-600 mb-4">
                Selecione um arquivo PDF do formulário de Registro de Requisição de Projeto.
              </p>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-red-500 transition-colors">
                <FileText className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                <label htmlFor="pdf-file-upload" className="cursor-pointer">
                  <span className="text-red-600 hover:text-red-700 font-medium">
                    Clique para selecionar
                  </span>
                  <span className="text-slate-600"> ou arraste o arquivo PDF aqui</span>
                  <input
                    id="pdf-file-upload"
                    type="file"
                    accept=".pdf"
                    onChange={handlePdfFileChange}
                    className="hidden"
                    disabled={importingPdf}
                  />
                </label>
                {selectedPdfFile && (
                  <p className="mt-4 text-sm text-slate-700">
                    <strong>Arquivo selecionado:</strong> {selectedPdfFile.name}
                  </p>
                )}
              </div>
            </div>

            {!pdfData && (
              <div className="flex justify-center">
                <Button
                  onClick={handleProcessPdf}
                  disabled={importingPdf || !selectedPdfFile}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {importingPdf ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processando...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Processar PDF
                    </>
                  )}
                </Button>
              </div>
            )}

            {pdfData && (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="font-semibold text-sm text-green-900 mb-2">✓ PDF Processado com Sucesso!</h4>
                  <p className="text-xs text-green-800">Revise os dados extraídos abaixo e confirme a importação.</p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                  <h4 className="font-semibold text-slate-900 mb-3">Dados Extraídos:</h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-600">BIC</label>
                      <p className="text-sm text-slate-900">{pdfData.bic || '-'}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">CNPJ</label>
                      <p className="text-sm text-slate-900">{pdfData.cnpj || '-'}</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600">Razão Social</label>
                    <p className="text-sm text-slate-900 font-semibold">{pdfData.razao_social || '-'}</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600">Nome Fantasia</label>
                    <p className="text-sm text-slate-900">{pdfData.nome_fantasia || '-'}</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600">Endereço Completo</label>
                    <p className="text-sm text-slate-900">{pdfData.endereco || '-'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-600">Email</label>
                      <p className="text-sm text-slate-900">{pdfData.email || '-'}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">Telefone</label>
                      <p className="text-sm text-slate-900">{pdfData.telefone || '-'}</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600">Central</label>
                    <p className="text-sm text-slate-900">{pdfData.central || '-'}</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600">Materiais Previstos</label>
                    <p className="text-sm text-slate-900">{pdfData.materiais_previstos || '-'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-600">Data Prevista de Início</label>
                      <p className="text-sm text-slate-900">{pdfData.data_prevista_inicio || '-'}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">Consultor</label>
                      <p className="text-sm text-slate-900">{pdfData.consultor || '-'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>⚠️ Atenção:</strong> Verifique se os dados foram extraídos corretamente. Após confirmar, um novo cliente será criado no sistema.
                  </p>
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPdfData(null);
                      setSelectedPdfFile(null);
                    }}
                  >
                    Processar Outro PDF
                  </Button>
                  <Button
                    onClick={handleConfirmPdfImport}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Confirmar e Criar Cliente
                  </Button>
                </div>
              </div>
            )}

            {!pdfData && (
              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setImportPdfDialogOpen(false);
                    setSelectedPdfFile(null);
                  }}
                  disabled={importingPdf}
                >
                  Cancelar
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Importação */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Importar Clientes e Obras do Excel</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm text-slate-600 mb-4">
                Selecione um arquivo Excel (.xlsx) contendo os dados dos clientes e obras.
              </p>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
                <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <span className="text-blue-600 hover:text-blue-700 font-medium">
                    Clique para selecionar
                  </span>
                  <span className="text-slate-600"> ou arraste o arquivo aqui</span>
                  <input
                    id="file-upload"
                    type="file"
                    accept=".xlsx"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={importing}
                  />
                </label>
                {selectedFile && (
                  <p className="mt-4 text-sm text-slate-700">
                    <strong>Arquivo selecionado:</strong> {selectedFile.name}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-sm text-blue-900 mb-2">Formato esperado do arquivo:</h4>
              <p className="text-xs text-blue-800 mb-2">As colunas devem estar nesta ordem (primeira linha como cabeçalho):</p>
              <div className="bg-white p-2 rounded overflow-x-auto">
                <code className="text-xs block">
                  NR_SQ | DATA_RECEB | DATA_LIMITE | PRAZO | RAZAO_SOCIAL | OS | BIC | QT_B190 | VALOR | ENDERECO | NUM | BAIRRO | CIDADE | LOCAL_MAPS | UF | CEP | NOME_FANTASIA | CONTATOs | TELEFONE | TIPO_DOC | CNPJ_CPF | ART | RECEB_OS | DATA_LIMITE | CONTATADO | VISITA | ORC | ENVIO_CROQUI | RGCO | CONST_ABRIGO | LIBERA_B190 | ENTREGA_B190 | PREV_MONT | DATA_MONT | ENVIO_PASTA | FATURAMENTO | NOTAS
                </code>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Importante:</strong> Os clientes e obras existentes serão atualizados se já existirem no sistema (baseado no CNPJ/Razão Social e número da OS).
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setImportDialogOpen(false);
                  setSelectedFile(null);
                }}
                disabled={importing}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleImportClientes}
                disabled={importing || !selectedFile}
                className="bg-green-600 hover:bg-green-700"
              >
                {importing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Importando...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Importar
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Clientes;
