import { useEffect, useState } from 'react';
import Papa from 'papaparse';
import axios from 'axios';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Search, Moon, Sun, Phone, Mail, MapPin, MessageCircle,
  Calendar, FileText, TrendingUp, Building2, CheckCircle,
  Clock, AlertTriangle, XCircle, Filter, MessageSquare, Plus
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import '@/styles/dashboard-obras.css';

const ETAPAS_OBRA = [
  'OS RECEBIDA',
  'PRIMEIRO CONTATO',
  'VISITA',
  'ENVIO DADOS ULTRAGAZ',
  'ENVIO PROJETO CLIENTE',
  'CONSTRUIR ABRIGO',
  'LIBERAR B190',
  'ENTREGUE B190',
  'AGENDAR MONTAGEM',
  'EXECUÇÃO',
  'ENVIAR PASTA',
  'FATURAMENTO'
];

const DashboardObras = ({ user }) => {
  const [darkMode, setDarkMode] = useState(false);
  const [obras, setObras] = useState([]);
  const [obrasFiltradas, setObrasFiltradas] = useState([]);
  const [despesas, setDespesas] = useState([]);
  const [loading, setLoading] = useState(true);

  // Função para formatar valores em Real Brasileiro
  const formatarMoeda = (valor) => {
    if (!valor || valor === '' || valor === null) return 'R$ 0,00';
    const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(numero);
  };
  
  // Filtros
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('todos');
  const [cidadeFiltro, setCidadeFiltro] = useState('todas');
  const [limitePorPagina, setLimitePorPagina] = useState(20);
  const [ocultarConcluidas, setOcultarConcluidas] = useState(false);
  const [ocultarCanceladas, setOcultarCanceladas] = useState(false);
  
  // Modals
  const [obraSelecionada, setObraSelecionada] = useState(null);
  const [showDetalhes, setShowDetalhes] = useState(false);
  const [showNotasFiscais, setShowNotasFiscais] = useState(false);
  const [showResumoMensal, setShowResumoMensal] = useState(false);
  const [showImportar, setShowImportar] = useState(false);
  const [showNotaDialog, setShowNotaDialog] = useState(false);
  const [textoNota, setTextoNota] = useState('');
  const [mesDespesas, setMesDespesas] = useState('corrente');
  const [urlImportacao, setUrlImportacao] = useState('https://docs.google.com/spreadsheets/d/1miOJdu8k2MFGCBAp2mMBEooeBdQbzTO4/edit?pli=1&gid=427694482#gid=427694482');
  const [importando, setImportando] = useState(false);
  const [showFaturamentoDialog, setShowFaturamentoDialog] = useState(false);
  const [formFaturamento, setFormFaturamento] = useState({
    nf_servicos_numero: '',
    nf_servicos_valor: '',
    nf_material_numero: '',
    nf_material_valor: '',
    data_faturamento: ''
  });

  const canViewFinancial = ['admin', 'financeiro'].includes(user?.role);
  
  // Função para verificar se usuário pode editar uma etapa específica
  const canEditEtapa = (nomeEtapa) => {
    const role = user?.role;
    
    // Admin e Supervisor podem editar tudo
    if (['admin', 'supervisor'].includes(role)) {
      return true;
    }
    
    // Técnico pode editar apenas etapas de campo
    if (role === 'tecnico') {
      const etapasTecnico = ['VISITA', 'AGENDAR MONTAGEM', 'EXECUÇÃO', 'ENVIAR PASTA'];
      return etapasTecnico.includes(nomeEtapa);
    }
    
    // Financeiro pode editar apenas FATURAMENTO
    if (role === 'financeiro') {
      return nomeEtapa === 'FATURAMENTO';
    }
    
    // Vendas pode editar etapas iniciais
    if (role === 'vendas') {
      const etapasVendas = ['OS RECEBIDA', 'PRIMEIRO CONTATO', 'ENVIO DADOS ULTRAGAZ', 'ENVIO PROJETO CLIENTE'];
      return etapasVendas.includes(nomeEtapa);
    }
    
    return false;
  };
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    carregarObras();
  }, []);

  useEffect(() => {
    filtrarObras();
  }, [obras, busca, statusFiltro, cidadeFiltro, ocultarConcluidas, ocultarCanceladas]);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
  const API = `${BACKEND_URL}/api`;

  const carregarObras = async () => {
    try {
      const response = await axios.get(`${API}/clientes`);
      // Filtrar apenas clientes com OS ativada
      const obrasAtivas = response.data
        .filter(cliente => cliente.os_ativada)
        .map(cliente => ({
          id: cliente.id,
          numero_cliente: cliente.numero_cliente,
          numero_os: cliente.os,
          razao_social: cliente.nome,
          nome_fantasia: cliente.nome,
          cnpj: '',
          projeto: '',
          bic: cliente.id,
          cidade: cliente.cidade || cliente.endereco?.split(',')[cliente.endereco?.split(',').length - 1] || '',
          endereco: cliente.endereco,
          contato: '',
          telefone: cliente.telefone,
          email: cliente.email || '',
          data_recebimento: cliente.created_at?.split('T')[0] || '',
          valor_orcado: cliente.valor_orcado || 0,
          valor_faturado: 0,
          qt_b190: 0,
          quantidade_cilindros: cliente.quantidade_cilindros || null,
          quantidade_tubulacao_estimada: cliente.quantidade_tubulacao_estimada || null,
          consultor_comercial: cliente.consultor_comercial || null,
          data_prevista_inicio: cliente.data_prevista_inicio || null,
          etapas: cliente.etapas || [],
          notas: cliente.notas || [],
          geolocalizacao: cliente.geolocalizacao,
          percentual_conclusao: cliente.percentual_conclusao || 0,
          equipe_nome: cliente.equipe_nome || 'Não atribuída'
        }));
      
      setObras(obrasAtivas);
      setLoading(false);
    } catch (error) {
      console.error('Erro ao carregar obras:', error);
      toast.error('Erro ao carregar obras');
      setLoading(false);
    }
  };

  const carregarDadosMockados = () => {
    const obrasMock = [
      {
        id: '285813',
        numero_os: '285813',
        razao_social: 'CABANA DO BOSQUE BEBIDAS E ALIM LTDA',
        nome_fantasia: 'Cabana do Bosque',
        cnpj: '12.345.678/0001-90',
        projeto: '0925',
        bic: 'BIC-0925',
        cidade: 'PORTO SEGURO',
        endereco: 'Av. Beira Mar, 500',
        contato: 'João Silva',
        telefone: '(73) 98765-4321',
        email: 'contato@cabana.com',
        data_recebimento: '2021-01-29',
        data_limite: '2021-03-29',
        valor_orcado: 85000,
        valor_faturado: 85000,
        qt_b190: 1.0,
        etapas: [
          { nome: 'OS RECEBIDA', concluida: true, data: '2021-01-29' },
          { nome: 'DATA LIMITE', concluida: true, data: '2021-01-29' },
          { nome: 'CONTATO', concluida: true, data: '2021-01-30' },
          { nome: 'VISITA', concluida: true, data: '2021-02-02' },
          { nome: 'RGCO', concluida: true, data: '2021-02-05' },
          { nome: 'CROQUI', concluida: true, data: '2021-02-08' },
          { nome: 'CONSTRUIR ABRIGO', concluida: true, data: '2021-02-15' },
          { nome: 'LIBERAR B190', concluida: true, data: '2021-02-20' },
          { nome: 'ENTREGAR B190', concluida: true, data: '2021-02-25' },
          { nome: 'AGENDAR MONTAGEM', concluida: true, data: '2021-03-01' },
          { nome: 'EXECUÇÃO', concluida: true, data: '2021-03-10' },
          { nome: 'ENVIAR PASTA', concluida: true, data: '2021-03-15' },
          { nome: 'FATURAR', concluida: true, data: '2021-03-20' }
        ],
        notas: 'Obra concluída com sucesso'
      },
      {
        id: '287888',
        numero_os: '287888',
        razao_social: 'CONSTRUTORA ELDORADO DE TEIXEIRA DE FREITAS',
        nome_fantasia: 'Eldorado',
        cnpj: '98.765.432/0001-10',
        projeto: '0948',
        bic: 'BIC-0948',
        cidade: 'TEIXEIRA DE FREITAS',
        endereco: 'Rua Principal, 1200',
        contato: 'Maria Santos',
        telefone: '(73) 91234-5678',
        email: 'contato@eldorado.com',
        data_recebimento: '2021-03-29',
        data_limite: '2021-05-29',
        valor_orcado: 120000,
        valor_faturado: 120000,
        qt_b190: 2.0,
        etapas: [
          { nome: 'OS RECEBIDA', concluida: true, data: '2021-03-29' },
          { nome: 'DATA LIMITE', concluida: true, data: '2021-03-29' },
          { nome: 'CONTATO', concluida: true, data: '2021-03-30' },
          { nome: 'VISITA', concluida: true, data: '2021-04-05' },
          { nome: 'RGCO', concluida: true, data: '2021-04-10' },
          { nome: 'CROQUI', concluida: true, data: '2021-04-15' },
          { nome: 'CONSTRUIR ABRIGO', concluida: true, data: '2021-04-25' },
          { nome: 'LIBERAR B190', concluida: true, data: '2021-05-01' },
          { nome: 'ENTREGAR B190', concluida: true, data: '2021-05-08' },
          { nome: 'AGENDAR MONTAGEM', concluida: true, data: '2021-05-12' },
          { nome: 'EXECUÇÃO', concluida: true, data: '2021-05-20' },
          { nome: 'ENVIAR PASTA', concluida: true, data: '2021-05-22' },
          { nome: 'FATURAR', concluida: true, data: '2021-05-25' }
        ],
        notas: 'Projeto executado conforme planejamento'
      },
      {
        id: '289882',
        numero_os: '289882',
        razao_social: 'JOAO BATISTA DIAS',
        nome_fantasia: 'JB Dias',
        cnpj: '11.222.333/0001-44',
        projeto: '0979',
        bic: 'BIC-0979',
        cidade: 'ILHEUS',
        endereco: 'Av. Soares Lopes, 890',
        contato: 'João Batista',
        telefone: '(73) 99876-5432',
        email: 'joao@email.com',
        data_recebimento: '2021-06-01',
        data_limite: '2025-02-28',
        valor_orcado: 95000,
        valor_faturado: 0,
        qt_b190: 1.5,
        etapas: [
          { nome: 'OS RECEBIDA', concluida: true, data: '2021-06-01' },
          { nome: 'DATA LIMITE', concluida: true, data: '2021-06-01' },
          { nome: 'CONTATO', concluida: true, data: '2021-06-02' },
          { nome: 'VISITA', concluida: true, data: '2021-06-10' },
          { nome: 'RGCO', concluida: true, data: '2021-06-15' },
          { nome: 'CROQUI', concluida: false, data: null },
          { nome: 'CONSTRUIR ABRIGO', concluida: false, data: null },
          { nome: 'LIBERAR B190', concluida: false, data: null },
          { nome: 'ENTREGAR B190', concluida: false, data: null },
          { nome: 'AGENDAR MONTAGEM', concluida: false, data: null },
          { nome: 'EXECUÇÃO', concluida: false, data: null },
          { nome: 'ENVIAR PASTA', concluida: false, data: null },
          { nome: 'FATURAR', concluida: false, data: null }
        ],
        notas: 'ATRASADA - Cliente não liberou croqui'
      }
    ];

    const despesasMock = [
      {
        equipe: 'SUPERVISOR',
        cidade: 'Porto Seguro',
        data_hora: '13/11, 06:59',
        alimentacao: 31.00,
        custo_medio_aliment: 31.00,
        hospedagem: 0.00,
        custo_medio_hotel: 0.00,
        combustivel: 0.00,
        km_l: 0.00,
        outras: 0.00,
        total: 31.00
      },
      {
        equipe: 'HS01',
        cidade: 'Jequié',
        data_hora: '18/11, 14:17',
        alimentacao: 643.62,
        custo_medio_aliment: 37.86,
        hospedagem: 681.00,
        custo_medio_hotel: 113.50,
        combustivel: 839.94,
        km_l: 10.66,
        outras: 12.00,
        total: 2176.56
      }
    ];

    setObras(obrasMock);
    setDespesas(despesasMock);
    setObrasFiltradas(obrasMock);
    setLoading(false);
  };

  const calcularStatusObra = (obra) => {
    const etapasConcluidas = obra.etapas.filter(e => e.concluida).length;
    const totalEtapas = obra.etapas.length;
    const percentualConcluido = (etapasConcluidas / totalEtapas) * 100;

    const hoje = new Date();
    const dataLimite = new Date(obra.data_limite);
    const atrasada = hoje > dataLimite && percentualConcluido < 100;

    if (percentualConcluido === 100) return 'concluido';
    if (atrasada) return 'atrasado';
    if (percentualConcluido > 0) return 'andamento';
    return 'negociacao';
  };

  const calcularProgresso = (obra) => {
    const etapasConcluidas = obra.etapas.filter(e => e.concluida).length;
    return (etapasConcluidas / obra.etapas.length) * 100;
  };

  const calcularDiasRestantes = (dataPrevista) => {
    if (!dataPrevista) return null;
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const dataLimite = new Date(dataPrevista);
    dataLimite.setHours(0, 0, 0, 0);
    
    const diffTime = dataLimite - hoje;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };

  const calcularDiasAguardando = (obra, etapa) => {
    if (!etapa || etapa.concluida) return 0;
    
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    // Encontrar o índice da etapa atual
    const indiceAtual = obra.etapas.findIndex(e => e.nome === etapa.nome);
    
    // Se for a primeira etapa não concluída, usar a data da última etapa concluída
    let dataReferencia = null;
    
    // Procurar a última etapa concluída antes desta
    for (let i = indiceAtual - 1; i >= 0; i--) {
      if (obra.etapas[i].concluida && obra.etapas[i].data_conclusao) {
        dataReferencia = new Date(obra.etapas[i].data_conclusao);
        break;
      }
    }
    
    // Se não houver etapa anterior concluída, usar a data de recebimento da obra
    if (!dataReferencia && obra.data_recebimento) {
      dataReferencia = new Date(obra.data_recebimento);
    }
    
    if (!dataReferencia) return 0;
    
    dataReferencia.setHours(0, 0, 0, 0);
    const diffTime = hoje - dataReferencia;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
  };

  const obterCorAguardando = (dias) => {
    if (dias >= 0 && dias <= 5) return 'text-green-600 bg-green-50';
    if (dias >= 6 && dias <= 10) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const obterProximaEtapa = (obra) => {
    const proximaEtapa = obra.etapas.find(e => !e.concluida);
    return proximaEtapa;
  };

  const filtrarObras = () => {
    let resultado = [...obras];

    if (busca) {
      resultado = resultado.filter(obra =>
        obra.numero_os.toLowerCase().includes(busca.toLowerCase()) ||
        obra.razao_social.toLowerCase().includes(busca.toLowerCase()) ||
        obra.cidade.toLowerCase().includes(busca.toLowerCase()) ||
        obra.projeto.toLowerCase().includes(busca.toLowerCase()) ||
        obra.cnpj.includes(busca) ||
        obra.telefone.includes(busca)
      );
    }

    if (statusFiltro !== 'todos') {
      resultado = resultado.filter(obra => calcularStatusObra(obra) === statusFiltro);
    }

    if (cidadeFiltro !== 'todas') {
      resultado = resultado.filter(obra => obra.cidade === cidadeFiltro);
    }

    if (ocultarConcluidas) {
      resultado = resultado.filter(obra => calcularStatusObra(obra) !== 'concluido');
    }

    if (ocultarCanceladas) {
      resultado = resultado.filter(obra => calcularStatusObra(obra) !== 'cancelado');
    }

    setObrasFiltradas(resultado.slice(0, limitePorPagina));
  };

  const obterKPIs = () => {
    const total = obras.length;
    const concluidas = obras.filter(o => calcularStatusObra(o) === 'concluido').length;
    const andamento = obras.filter(o => calcularStatusObra(o) === 'andamento').length;
    const atrasadas = obras.filter(o => calcularStatusObra(o) === 'atrasado').length;
    const negociacao = obras.filter(o => calcularStatusObra(o) === 'negociacao').length;
    const canceladas = obras.filter(o => calcularStatusObra(o) === 'cancelado').length;

    return { total, concluidas, andamento, atrasadas, negociacao, canceladas };
  };

  const abrirWhatsApp = (telefone, obra) => {
    const numero = telefone.replace(/\D/g, '');
    const mensagem = `Olá! Sobre a OS ${obra.numero_os} - ${obra.projeto}`;
    window.open(`https://wa.me/55${numero}?text=${encodeURIComponent(mensagem)}`, '_blank');
  };

  const abrirMaps = (endereco, cidade) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${endereco}, ${cidade}`)}`, '_blank');
  };

  const handleImportarObras = async () => {
    if (!urlImportacao || !urlImportacao.includes('docs.google.com/spreadsheets')) {
      toast.error('URL inválida do Google Sheets');
      return;
    }

    setImportando(true);
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const API = `${BACKEND_URL}/api`;
      
      const response = await axios.post(`${API}/importar-obras-sheets`, null, {
        params: { sheet_url: urlImportacao }
      });

      toast.success(`Importação concluída! ${response.data.obras_importadas} obras e ${response.data.clientes_importados} clientes importados.`);
      setShowImportar(false);
      
      // Recarregar dados
      carregarDadosMockados();
    } catch (error) {
      console.error('Erro na importação:', error);
      toast.error(error.response?.data?.detail || 'Erro ao importar obras. Verifique se a planilha está pública.');
    } finally {
      setImportando(false);
    }
  };

  const kpis = obterKPIs();
  const cidades = [...new Set(obras.map(o => o.cidade).filter(c => c && c.trim() !== ''))].sort();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }


  const handleAtualizarEtapa = async (etapaIndex, data_conclusao) => {
    if (!obraSelecionada) return;
    
    // Verificar se é a etapa de FATURAMENTO
    const etapa = obraSelecionada.etapas[etapaIndex];
    if (etapa.nome === 'FATURAMENTO' && data_conclusao && !obraSelecionada.data_faturamento) {
      // Abrir modal de faturamento
      setFormFaturamento({
        ...formFaturamento,
        data_faturamento: data_conclusao
      });
      setShowFaturamentoDialog(true);
      return;
    }
    
    try {
      const response = await axios.put(
        `${API}/clientes/${obraSelecionada.id}/etapas/${etapaIndex}`,
        {
          data_conclusao: data_conclusao,
          concluida: !!data_conclusao
        }
      );
      
      toast.success('Etapa atualizada com sucesso!');
      
      // Recarregar obras
      await carregarObras();
      
      // Atualizar obra selecionada
      const obraAtualizada = await axios.get(`${API}/clientes`);
      const obra = obraAtualizada.data.find(c => c.id === obraSelecionada.id);
      if (obra) {
        setObraSelecionada({
          ...obraSelecionada,
          etapas: obra.etapas,
          percentual_conclusao: obra.percentual_conclusao
        });
      }
    } catch (error) {
      console.error('Erro ao atualizar etapa:', error);
      toast.error('Erro ao atualizar etapa');
    }
  };

  const handleRegistrarFaturamento = async () => {
    if (!obraSelecionada) return;
    
    // Validar campos obrigatórios
    if (!formFaturamento.nf_servicos_numero || !formFaturamento.nf_servicos_valor) {
      toast.error('Preencha pelo menos o número e valor da NF de Serviços');
      return;
    }
    
    try {
      const payload = {
        nf_servicos_numero: formFaturamento.nf_servicos_numero,
        nf_servicos_valor: parseFloat(formFaturamento.nf_servicos_valor),
        nf_material_numero: formFaturamento.nf_material_numero || null,
        nf_material_valor: formFaturamento.nf_material_valor ? parseFloat(formFaturamento.nf_material_valor) : null,
        data_faturamento: formFaturamento.data_faturamento
      };
      
      const response = await axios.post(
        `${API}/clientes/${obraSelecionada.id}/faturamento`,
        payload
      );
      
      toast.success('Faturamento registrado com sucesso! Receita criada automaticamente.');
      
      // Marcar a etapa FATURAMENTO como concluída
      const faturamentoIndex = obraSelecionada.etapas.findIndex(e => e.nome === 'FATURAMENTO');
      if (faturamentoIndex >= 0) {
        await axios.put(
          `${API}/clientes/${obraSelecionada.id}/etapas/${faturamentoIndex}`,
          {
            data_conclusao: formFaturamento.data_faturamento,
            concluida: true
          }
        );
      }
      
      // Fechar modal
      setShowFaturamentoDialog(false);
      setFormFaturamento({
        nf_servicos_numero: '',
        nf_servicos_valor: '',
        nf_material_numero: '',
        nf_material_valor: '',
        data_faturamento: ''
      });
      
      // Recarregar obras
      await carregarObras();
      
      // Atualizar obra selecionada
      const obraAtualizada = await axios.get(`${API}/clientes`);
      const obra = obraAtualizada.data.find(c => c.id === obraSelecionada.id);
      if (obra) {
        setObraSelecionada(obra);
      }
      
    } catch (error) {
      console.error('Erro ao registrar faturamento:', error);
      toast.error('Erro ao registrar faturamento');
    }
  };


  const handleGerarFormularios = async (clienteId) => {
    try {
      // Fazer download do PDF
      const response = await axios.get(`${API}/clientes/${clienteId}/gerar-formularios`, {
        responseType: 'blob'
      });
      
      // Criar URL temporária para o blob
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `formularios_${clienteId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Formulários gerados com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar formulários:', error);
      toast.error('Erro ao gerar formulários');
    }
  };


  const handleAdicionarNota = async () => {
    if (!textoNota.trim()) {
      toast.error('Digite uma nota antes de salvar');
      return;
    }

    try {
      await axios.post(`${API}/clientes/${obraSelecionada.id}/notas`, {
        texto: textoNota
      });
      
      toast.success('Nota adicionada com sucesso!');
      setShowNotaDialog(false);
      setTextoNota('');
      
      // Recarregar obras para atualizar as notas
      await carregarObras();
      
      // Atualizar obra selecionada
      const obraAtualizada = await axios.get(`${API}/clientes`);
      const obra = obraAtualizada.data.find(c => c.id === obraSelecionada.id);
      if (obra) {
        setObraSelecionada({
          ...obraSelecionada,
          notas: obra.notas || []
        });
      }
    } catch (error) {
      console.error('Erro ao adicionar nota:', error);
      toast.error('Erro ao adicionar nota');
    }
  };



  return (
    <div className={`dashboard-obras ${darkMode ? 'dark-mode' : ''}`}>
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-brand">
          <div className="logo-box">
            <Building2 className="logo-icon" />
          </div>
          <div>
            <h1 className="header-title">Dashboard de Gestão de Obras</h1>
            <p className="header-subtitle">Itabuna | sex, 21 de nov de 2025 | 17:08</p>
          </div>
        </div>
        
        <div className="header-actions">
          {isAdmin && (
            <Button
              className="btn-header btn-success"
              onClick={() => setShowImportar(true)}
              data-testid="btn-importar-obras"
            >
              <TrendingUp className="btn-icon" />
              Importar Obras
            </Button>
          )}
          {canViewFinancial && (
            <>
              <Button
                className="btn-header btn-primary"
                onClick={() => setShowResumoMensal(true)}
                data-testid="btn-resumo-mensal"
              >
                <Calendar className="btn-icon" />
                Resumo Mensal
              </Button>
              <Button
                className="btn-header btn-danger"
                onClick={() => window.location.href = '/logout'}
              >
                Sair
              </Button>
              <Button
                className="btn-header btn-info"
                onClick={() => setShowNotasFiscais(true)}
                data-testid="btn-notas-fiscais"
              >
                <FileText className="btn-icon" />
                Notas Fiscais
              </Button>
            </>
          )}
          <Button
            className="btn-header btn-toggle"
            onClick={() => setDarkMode(!darkMode)}
            data-testid="toggle-dark-mode"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          <div className="user-badge">Usuário: {user?.name}</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-cards">
        <div className="kpi-card kpi-total" onClick={() => setStatusFiltro('todos')} data-testid="kpi-total">
          <div className="kpi-icon">
            <Building2 />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total de Obras</div>
            <div className="kpi-value">{kpis.total}</div>
          </div>
        </div>

        <div className="kpi-card kpi-concluidas" onClick={() => setStatusFiltro('concluido')} data-testid="kpi-concluidas">
          <div className="kpi-icon">
            <CheckCircle />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Concluídas</div>
            <div className="kpi-value">{kpis.concluidas}</div>
          </div>
        </div>

        <div className="kpi-card kpi-andamento" onClick={() => setStatusFiltro('andamento')} data-testid="kpi-andamento">
          <div className="kpi-icon">
            <Clock />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Em Andamento</div>
            <div className="kpi-value">{kpis.andamento}</div>
          </div>
        </div>

        <div className="kpi-card kpi-atrasadas" onClick={() => setStatusFiltro('atrasado')} data-testid="kpi-atrasadas">
          <div className="kpi-icon">
            <AlertTriangle />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Atrasadas</div>
            <div className="kpi-value">{kpis.atrasadas}</div>
          </div>
        </div>

        <div className="kpi-card kpi-negociacao" onClick={() => setStatusFiltro('negociacao')} data-testid="kpi-negociacao">
          <div className="kpi-icon">
            <FileText />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Em Negociação</div>
            <div className="kpi-value">{kpis.negociacao}</div>
          </div>
        </div>

        <div className="kpi-card kpi-canceladas" onClick={() => setStatusFiltro('cancelado')} data-testid="kpi-canceladas">
          <div className="kpi-icon">
            <XCircle />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Canceladas</div>
            <div className="kpi-value">{kpis.canceladas}</div>
          </div>
        </div>
      </div>

      {/* Widget de Despesas */}
      {canViewFinancial && (
        <div className="despesas-widget">
          <div className="widget-header">
            <h3>Despesas de Novembro de 2025</h3>
            <div className="widget-tabs">
              <button 
                className={mesDespesas === 'anterior' ? 'active' : ''}
                onClick={() => setMesDespesas('anterior')}
              >
                Mês anterior
              </button>
              <button 
                className={mesDespesas === 'corrente' ? 'active' : ''}
                onClick={() => setMesDespesas('corrente')}
              >
                Mês corrente
              </button>
            </div>
          </div>
          <div className="despesas-table-wrapper">
            <table className="despesas-table">
              <thead>
                <tr>
                  <th>EQUIPE</th>
                  <th>CIDADE</th>
                  <th>DATA/HORA</th>
                  <th>ALIMENTAÇÃO</th>
                  <th>CUSTO MÉD. ALIMENT.</th>
                  <th>HOSPEDAGEM</th>
                  <th>CUSTO MÉD. HOTEL</th>
                  <th>COMBUSTÍVEL</th>
                  <th>KM/L</th>
                  <th>OUTRAS</th>
                  <th>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {despesas.map((d, idx) => (
                  <tr key={idx}>
                    <td>{d.equipe}</td>
                    <td>{d.cidade}</td>
                    <td>{d.data_hora}</td>
                    <td>{formatarMoeda(d.alimentacao)}</td>
                    <td className="custo-medio">{formatarMoeda(d.custo_medio_aliment)}</td>
                    <td>{formatarMoeda(d.hospedagem)}</td>
                    <td className="custo-medio">{formatarMoeda(d.custo_medio_hotel)}</td>
                    <td>{formatarMoeda(d.combustivel)}</td>
                    <td className={d.km_l >= 10 ? 'km-bom' : d.km_l >= 8 ? 'km-medio' : 'km-ruim'}>
                      {d.km_l.toFixed(2)} km/l
                    </td>
                    <td>{formatarMoeda(d.outras)}</td>
                    <td className="total-despesa">{formatarMoeda(d.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="filtros-container">
        <div className="filtro-busca">
          <Search className="search-icon" />
          <Input
            placeholder="Buscar em todos os campos (cliente, CNPJ, telefone, cidade, notas, valores...)"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="input-busca"
            data-testid="search-obras"
          />
        </div>

        <div className="filtros-grid">
          <Select value={statusFiltro} onValueChange={setStatusFiltro}>
            <SelectTrigger data-testid="filter-status" className="filtro-select">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos status</SelectItem>
              <SelectItem value="concluido">Concluída</SelectItem>
              <SelectItem value="andamento">Em Andamento</SelectItem>
              <SelectItem value="atrasado">Atrasada</SelectItem>
              <SelectItem value="negociacao">Em Negociação</SelectItem>
              <SelectItem value="cancelado">Canceladas</SelectItem>
            </SelectContent>
          </Select>

          <Select value={cidadeFiltro} onValueChange={setCidadeFiltro}>
            <SelectTrigger data-testid="filter-cidade" className="filtro-select">
              <SelectValue placeholder="Cidades" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas cidades</SelectItem>
              {cidades.map(cidade => (
                <SelectItem key={cidade} value={cidade}>{cidade}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={String(limitePorPagina)} onValueChange={(v) => setLimitePorPagina(Number(v))}>
            <SelectTrigger className="filtro-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="20">20 registros</SelectItem>
              <SelectItem value="30">30 registros</SelectItem>
              <SelectItem value="50">50 registros</SelectItem>
            </SelectContent>
          </Select>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={ocultarConcluidas}
              onChange={(e) => setOcultarConcluidas(e.target.checked)}
            />
            Ocultar concluídas
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={ocultarCanceladas}
              onChange={(e) => setOcultarCanceladas(e.target.checked)}
            />
            Ocultar canceladas
          </label>
        </div>
      </div>

      {/* Tabela de Obras */}
      <div className="obras-table-container">
        <table className="obras-table">
          <thead>
            <tr>
              <th>OS</th>
              <th>RECEBIDO EM</th>
              <th>PRJ</th>
              <th>CLIENTE</th>
              <th>CIDADE</th>
              <th>PROGRESSÃO</th>
              <th>AGUARDANDO</th>
              <th>NOTAS</th>
            </tr>
          </thead>
          <tbody>
            {obrasFiltradas.map((obra) => {
              const progresso = calcularProgresso(obra);
              const proximaEtapa = obterProximaEtapa(obra);
              const status = calcularStatusObra(obra);

              return (
                <tr
                  key={obra.id}
                  className={`obra-row status-${status}`}
                  onClick={() => {
                    setObraSelecionada(obra);
                    setShowDetalhes(true);
                  }}
                  data-testid={`obra-row-${obra.id}`}
                >
                  <td className="col-os">{obra.numero_os}</td>
                  <td className="col-data">{new Date(obra.data_recebimento).toLocaleDateString('pt-BR')}</td>
                  <td className="col-prj">{obra.projeto}</td>
                  <td className="col-cliente">
                    <div className="cliente-info">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="cliente-nome font-semibold text-slate-800">
                              {obra.razao_social && obra.razao_social.length > 40 
                                ? `${obra.razao_social.substring(0, 40)}...` 
                                : obra.razao_social}
                            </div>
                          </TooltipTrigger>
                          {obra.razao_social && obra.razao_social.length > 40 && (
                            <TooltipContent className="bg-slate-800 text-white">
                              <p className="max-w-md">{obra.razao_social}</p>
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>
                      <div className="cliente-detalhes text-xs text-slate-600 mt-1 space-y-0.5">
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                          {obra.cidade && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {obra.cidade}
                            </span>
                          )}
                          {obra.quantidade_cilindros && (
                            <span className="font-medium">
                              {obra.quantidade_cilindros} cilindro{obra.quantidade_cilindros !== 1 ? 's' : ''}
                            </span>
                          )}
                          {obra.quantidade_tubulacao_estimada && (
                            <span className="font-medium">
                              {obra.quantidade_tubulacao_estimada}m tubulação
                            </span>
                          )}
                          {obra.consultor_comercial && (
                            <span className="text-blue-600">
                              Consultor: {obra.consultor_comercial}
                            </span>
                          )}
                          {isAdmin && obra.valor_orcado && (
                            <span className="font-semibold text-green-700">
                              {formatarMoeda(obra.valor_orcado)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="col-cidade">{obra.cidade}</td>
                  <td className="col-progresso">
                    <div className="progresso-container">
                      <div className="progresso-bar">
                        <div 
                          className={`progresso-fill status-${status}`}
                          style={{ width: `${progresso}%` }}
                        />
                      </div>
                      <span className="progresso-label">{progresso.toFixed(0)}%</span>
                    </div>
                    {obra.data_prevista_inicio && (
                      <div className="text-xs text-center mt-1">
                        {(() => {
                          const diasRestantes = calcularDiasRestantes(obra.data_prevista_inicio);
                          if (diasRestantes === null) return null;
                          
                          const corClasse = diasRestantes < 0 
                            ? 'text-red-600 font-semibold' 
                            : diasRestantes <= 10 
                            ? 'text-yellow-600 font-medium' 
                            : 'text-green-600';
                          
                          return (
                            <span className={corClasse}>
                              {diasRestantes < 0 
                                ? `${Math.abs(diasRestantes)} dias vencido` 
                                : `${diasRestantes} dias restantes`}
                            </span>
                          );
                        })()}
                      </div>
                    )}
                  </td>
                  <td className="col-aguardando">
                    {proximaEtapa ? (
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-sm font-medium">{proximaEtapa.nome}</span>
                        {(() => {
                          const diasAguardando = calcularDiasAguardando(obra, proximaEtapa);
                          const corClasse = obterCorAguardando(diasAguardando);
                          
                          return (
                            <span className={`text-xs px-2 py-1 rounded font-semibold ${corClasse}`}>
                              {diasAguardando === 0 ? 'Iniciando' : `${diasAguardando} dia${diasAguardando !== 1 ? 's' : ''}`}
                            </span>
                          );
                        })()}
                      </div>
                    ) : (
                      <span className="text-green-600 font-semibold">🏁 Concluída</span>
                    )}
                  </td>
                  <td className="col-notas" onClick={(e) => e.stopPropagation()}>
                    {obra.notas && obra.notas.length > 0 && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <div className="flex items-center gap-1">
                              <MessageSquare className="h-5 w-5 text-blue-600" />
                              <span className="text-xs font-semibold">{obra.notas.length}</span>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-sm bg-white/95 backdrop-blur-md shadow-xl border border-slate-200 p-4">
                            <div className="space-y-2">
                              {obra.notas.slice(-3).reverse().map((nota, idx) => (
                                <div key={nota.id || idx} className="border-b border-slate-200 pb-2 last:border-0">
                                  <p className="text-sm font-semibold text-slate-800">{nota.usuario_nome}</p>
                                  <p className="text-xs text-slate-600">
                                    {new Date(nota.data_hora).toLocaleString('pt-BR', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </p>
                                  <p className="text-sm mt-1 text-slate-700">{nota.texto}</p>
                                </div>
                              ))}
                              {obra.notas.length > 3 && (
                                <p className="text-xs text-slate-500 text-center font-medium">
                                  +{obra.notas.length - 3} nota(s) mais antigas
                                </p>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal de Detalhes */}
      <Dialog open={showDetalhes} onOpenChange={setShowDetalhes}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto modal-obras">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="modal-title">Detalhes da Obra - OS {obraSelecionada?.numero_os}</DialogTitle>
              <div className="flex gap-2">
                <Button
                  onClick={() => setShowNotaDialog(true)}
                  className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
                >
                  <MessageSquare className="h-4 w-4" />
                  Nova Nota
                </Button>
                <Button
                  onClick={() => handleGerarFormularios(obraSelecionada.id)}
                  className="bg-red-600 hover:bg-red-700 flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Gerar Formulários
                </Button>
              </div>
            </div>
          </DialogHeader>
          {obraSelecionada && (
            <div className="modal-content">
              <div className="modal-grid">
                <div className="modal-col">
                  <h3 className="modal-section-title">Informações Gerais</h3>
                  <div className="info-grid">
                    <div className="info-row">
                      <span className="info-label">Razão Social:</span>
                      <span className="info-value">{obraSelecionada.razao_social}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Nome Fantasia:</span>
                      <span className="info-value">{obraSelecionada.nome_fantasia}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">CNPJ:</span>
                      <span className="info-value">{obraSelecionada.cnpj}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Projeto:</span>
                      <span className="info-value">{obraSelecionada.projeto}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">BIC:</span>
                      <span className="info-value">{obraSelecionada.bic}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Contato:</span>
                      <span className="info-value">{obraSelecionada.contato}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Telefone:</span>
                      <span className="info-value">{obraSelecionada.telefone}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Email:</span>
                      <span className="info-value">{obraSelecionada.email}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Cidade:</span>
                      <span className="info-value">{obraSelecionada.cidade}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Equipe Responsável:</span>
                      <span className="info-value font-semibold text-blue-700">{obraSelecionada.equipe_nome}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Endereço:</span>
                      <span className="info-value">{obraSelecionada.endereco}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Data Recebimento:</span>
                      <span className="info-value">{new Date(obraSelecionada.data_recebimento).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Data Limite:</span>
                      <span className="info-value">{new Date(obraSelecionada.data_limite).toLocaleDateString('pt-BR')}</span>
                    </div>
                    {canViewFinancial && (
                      <>
                        <div className="info-row">
                          <span className="info-label">Valor Orçado:</span>
                          <span className="info-value valor">{formatarMoeda(obraSelecionada.valor_orcado)}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Valor Faturado:</span>
                          <span className="info-value valor">{formatarMoeda(obraSelecionada.valor_faturado)}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="action-buttons">
                    <Button
                      className="btn-action btn-whatsapp"
                      onClick={() => abrirWhatsApp(obraSelecionada.telefone, obraSelecionada)}
                    >
                      <MessageCircle className="btn-icon" />
                      WhatsApp
                    </Button>
                    <Button
                      className="btn-action btn-phone"
                      onClick={() => window.location.href = `tel:${obraSelecionada.telefone}`}
                    >
                      <Phone className="btn-icon" />
                      Ligar
                    </Button>
                    <Button
                      className="btn-action btn-email"
                      onClick={() => window.location.href = `mailto:${obraSelecionada.email}`}
                    >
                      <Mail className="btn-icon" />
                      Email
                    </Button>
                    <Button
                      className="btn-action btn-maps"
                      onClick={() => abrirMaps(obraSelecionada.endereco, obraSelecionada.cidade)}
                    >
                      <MapPin className="btn-icon" />
                      Mapa
                    </Button>
                  </div>
                </div>

                <div className="modal-col">
                  <h3 className="modal-section-title">Timeline das Etapas</h3>
                  
                  {obraSelecionada.data_prevista_inicio && (
                    <div className="mb-4 p-3 rounded border-l-4 border-blue-500 bg-blue-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-blue-900">
                            📅 Prazo Final (Data Prevista Início Consumo)
                          </p>
                          <p className="text-xs text-blue-700 mt-1">
                            {new Date(obraSelecionada.data_prevista_inicio).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                        <div className="text-right">
                          {(() => {
                            const diasRestantes = calcularDiasRestantes(obraSelecionada.data_prevista_inicio);
                            if (diasRestantes === null) return null;
                            
                            const corClasse = diasRestantes < 0 
                              ? 'text-red-700 bg-red-100' 
                              : diasRestantes <= 10 
                              ? 'text-yellow-700 bg-yellow-100' 
                              : 'text-green-700 bg-green-100';
                            
                            return (
                              <div className={`px-3 py-2 rounded font-bold ${corClasse}`}>
                                {diasRestantes < 0 
                                  ? `${Math.abs(diasRestantes)} dias atrasado` 
                                  : diasRestantes === 0
                                  ? 'VENCE HOJE'
                                  : `${diasRestantes} dias restantes`}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="space-y-3">
                    {obraSelecionada.etapas && obraSelecionada.etapas.map((etapa, index) => {
                      const podeEditar = canEditEtapa(etapa.nome);
                      return (
                      <div key={index} className={`p-3 rounded border ${etapa.concluida ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'} ${!podeEditar ? 'opacity-60' : ''}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            {etapa.concluida && <CheckCircle className="h-4 w-4 text-green-600" />}
                            <span className="font-semibold text-sm">{etapa.nome}</span>
                            {!podeEditar && (
                              <span className="text-xs text-slate-500 ml-2">(Sem permissão)</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Input
                            type="date"
                            value={etapa.data_conclusao || ''}
                            onChange={(e) => {
                              const novasEtapas = [...obraSelecionada.etapas];
                              novasEtapas[index] = { ...etapa, data_conclusao: e.target.value };
                              setObraSelecionada({ ...obraSelecionada, etapas: novasEtapas });
                            }}
                            className="text-sm"
                            disabled={!podeEditar}
                          />
                          <Button
                            size="sm"
                            onClick={() => handleAtualizarEtapa(index, obraSelecionada.etapas[index].data_conclusao)}
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={!podeEditar}
                          >
                            Salvar
                          </Button>
                        </div>
                        {etapa.data_conclusao && (
                          <div className="text-xs text-slate-600 mt-2 space-y-1">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-3 w-3 text-green-600" />
                              <span>
                                Concluída em: <strong>{new Date(etapa.data_conclusao).toLocaleDateString('pt-BR')}</strong>
                              </span>
                            </div>
                            {etapa.atualizado_por && (
                              <div className="flex items-center gap-2 text-slate-500">
                                <span className="ml-5">
                                  Atualizado por: <strong className="text-blue-600">{etapa.atualizado_por}</strong>
                                  {etapa.atualizado_em && (
                                    <span className="ml-2">
                                      em {new Date(etapa.atualizado_em).toLocaleString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                    })}
                  </div>
                  
                  <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                    <div className="text-sm font-semibold text-blue-900">Progresso da Obra</div>
                    <Progress value={obraSelecionada.percentual_conclusao || 0} className="mt-2" />
                    <div className="text-xs text-blue-700 mt-1">
                      {(obraSelecionada.percentual_conclusao || 0).toFixed(2)}% concluído
                    </div>
                  </div>

                  <div className="notas-section mt-4 p-4 bg-slate-50 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-lg font-semibold text-slate-700">Notas e Observações</h3>
                      <Button 
                        size="sm"
                        onClick={() => setShowNotaDialog(true)}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Nova Nota
                      </Button>
                    </div>
                    
                    {obraSelecionada.notas && obraSelecionada.notas.length > 0 ? (
                      <div className="space-y-3">
                        {obraSelecionada.notas.map((nota, idx) => (
                          <div key={nota.id || idx} className="bg-white p-3 rounded border border-slate-200">
                            <div className="flex justify-between items-start mb-1">
                              <p className="text-sm font-semibold text-slate-700">{nota.usuario_nome}</p>
                              <p className="text-xs text-slate-500">
                                {new Date(nota.data_hora).toLocaleString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                            <p className="text-sm text-slate-600">{nota.texto}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-slate-500">
                        <p className="text-sm">Nenhuma nota adicionada ainda.</p>
                        <p className="text-xs mt-1">Clique em "Nova Nota" para adicionar observações sobre esta obra.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>


      {/* Modal de Nova Nota */}
      <Dialog open={showNotaDialog} onOpenChange={setShowNotaDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar Nota</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <textarea
              value={textoNota}
              onChange={(e) => setTextoNota(e.target.value)}
              placeholder="Digite sua nota aqui..."
              className="w-full h-32 p-3 border border-slate-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowNotaDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAdicionarNota} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-1" />
                Salvar Nota
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Faturamento */}
      <Dialog open={showFaturamentoDialog} onOpenChange={setShowFaturamentoDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Faturamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-2">ℹ️ Previsão de Pagamento Automática</h3>
              <p className="text-sm text-blue-700">
                • NF emitida de 1 a 15: Pagamento dia <strong>15 do mês seguinte</strong><br />
                • NF emitida de 16 a 25: Pagamento dia <strong>25 do mês seguinte</strong>
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-slate-700">📄 NF de Serviços</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Número da NF *</label>
                  <Input
                    placeholder="Ex: 123456"
                    value={formFaturamento.nf_servicos_numero}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_servicos_numero: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Valor (R$) *</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formFaturamento.nf_servicos_valor}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_servicos_valor: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-slate-700">📦 NF de Material (DANFE)</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Número da DANFE</label>
                  <Input
                    placeholder="Ex: 789012"
                    value={formFaturamento.nf_material_numero}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_material_numero: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Valor (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formFaturamento.nf_material_valor}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_material_valor: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Data de Faturamento *</label>
              <Input
                type="date"
                value={formFaturamento.data_faturamento}
                onChange={(e) => setFormFaturamento({...formFaturamento, data_faturamento: e.target.value})}
              />
            </div>

            {formFaturamento.data_faturamento && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <p className="text-sm font-medium text-green-800">
                  ✓ Previsão de Pagamento: {(() => {
                    const data = new Date(formFaturamento.data_faturamento + 'T00:00:00');
                    const dia = data.getDate();
                    let previsao;
                    
                    if (dia <= 15) {
                      previsao = new Date(data.getFullYear(), data.getMonth() + 1, 15);
                    } else {
                      previsao = new Date(data.getFullYear(), data.getMonth() + 1, 25);
                    }
                    
                    return previsao.toLocaleDateString('pt-BR');
                  })()}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowFaturamentoDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleRegistrarFaturamento} className="bg-green-600 hover:bg-green-700">
                <Plus className="h-4 w-4 mr-1" />
                Registrar Faturamento
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>


      {/* Modal de Faturamento */}
      <Dialog open={showFaturamentoDialog} onOpenChange={setShowFaturamentoDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Faturamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-2">ℹ️ Previsão de Pagamento Automática</h3>
              <p className="text-sm text-blue-700">
                • NF emitida de 1 a 15: Pagamento dia <strong>15 do mês seguinte</strong><br />
                • NF emitida de 16 a 25: Pagamento dia <strong>25 do mês seguinte</strong>
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-slate-700">📄 NF de Serviços</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Número da NF *</label>
                  <Input
                    placeholder="Ex: 123456"
                    value={formFaturamento.nf_servicos_numero}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_servicos_numero: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Valor (R$) *</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formFaturamento.nf_servicos_valor}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_servicos_valor: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-slate-700">📦 NF de Material (DANFE)</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Número da DANFE</label>
                  <Input
                    placeholder="Ex: 789012"
                    value={formFaturamento.nf_material_numero}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_material_numero: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Valor (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formFaturamento.nf_material_valor}
                    onChange={(e) => setFormFaturamento({...formFaturamento, nf_material_valor: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Data de Faturamento *</label>
              <Input
                type="date"
                value={formFaturamento.data_faturamento}
                onChange={(e) => setFormFaturamento({...formFaturamento, data_faturamento: e.target.value})}
              />
            </div>

            {formFaturamento.data_faturamento && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <p className="text-sm font-medium text-green-800">
                  ✓ Previsão de Pagamento: {(() => {
                    const data = new Date(formFaturamento.data_faturamento + 'T00:00:00');
                    const dia = data.getDate();
                    let previsao;
                    
                    if (dia <= 15) {
                      previsao = new Date(data.getFullYear(), data.getMonth() + 1, 15);
                    } else {
                      previsao = new Date(data.getFullYear(), data.getMonth() + 1, 25);
                    }
                    
                    return previsao.toLocaleDateString('pt-BR');
                  })()}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowFaturamentoDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleRegistrarFaturamento} className="bg-green-600 hover:bg-green-700">
                <Plus className="h-4 w-4 mr-1" />
                Registrar Faturamento
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Importação */}
      <Dialog open={showImportar} onOpenChange={setShowImportar}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Importar Obras do Google Sheets</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm text-slate-600 mb-4">
                Cole a URL da planilha do Google Sheets. A planilha deve estar <strong>pública</strong> (qualquer pessoa com o link pode visualizar).
              </p>
              <div className="space-y-2">
                <label className="text-sm font-medium">URL da Planilha:</label>
                <Input
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={urlImportacao}
                  onChange={(e) => setUrlImportacao(e.target.value)}
                  className="w-full"
                  disabled={importando}
                />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-sm text-blue-900 mb-2">Formato esperado da planilha:</h4>
              <p className="text-xs text-blue-800 mb-2">As colunas devem estar nesta ordem:</p>
              <code className="text-xs bg-white p-2 rounded block overflow-x-auto">
                NR_SQ | FINAL | DATA_RECEB | DATA_LIMITE | PRAZO | RAZAO_SOCIAL | CONT | VISIT | ORC | LIB | PRJ | EXEC | $$$ | OS | BIC | QT_B190 | VALOR | ENDERECO | NUM | BAIRRO | CIDADE | LOCAL_MAPS | UF | CEP | NOME_FANTASIA | CONTATOs | TELEFONE | TIPO_DOC | CNPJ_CPF | ART | RECEB_OS | DATA_LIMITE | CONTATADO | VISITA | ORC | ENVIO_CROQUI | RGCO | CONST_ABRIGO | LIBERA_B190 | ENTREGA_B190 | PREV_MONT | DATA_MONT | ENVIO_PASTA | FATURAMENTO | NOTAS
              </code>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Importante:</strong> As obras existentes com o mesmo número de OS serão atualizadas. Novos clientes serão criados automaticamente.
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowImportar(false)}
                disabled={importando}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleImportarObras}
                disabled={importando || !urlImportacao}
                className="bg-green-600 hover:bg-green-700"
              >
                {importando ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Importando...
                  </>
                ) : (
                  <>
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Importar Obras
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

export default DashboardObras;
