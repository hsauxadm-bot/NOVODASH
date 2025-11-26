import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Utensils, Hotel, Fuel, MoreHorizontal, Receipt, DollarSign, Camera, Upload, MapPin, Users, CheckCircle2, Clock, XCircle, Check, ImageIcon } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CusteioDespesas = ({ user }) => {
  const [tipoSelecionado, setTipoSelecionado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [localizacao, setLocalizacao] = useState(null);
  const [comprovante, setComprovante] = useState(null);
  const [equipeUsuario, setEquipeUsuario] = useState(null);
  const [despesas, setDespesas] = useState([]);
  const [loadingDespesas, setLoadingDespesas] = useState(true);
  const [stats, setStats] = useState(null);
  const cameraInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    tipo: '',
    valor: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    quantidade_tecnicos: '1',
  });

  useEffect(() => {
    obterEquipeUsuario();
    obterLocalizacao();
    carregarDespesas();
    carregarEstatisticas();
  }, []);

  const obterEquipeUsuario = async () => {
    try {
      const response = await axios.get(`${API}/equipes`);
      const equipes = response.data || [];
      
      const minhaEquipe = equipes.find(eq => 
        eq.membros?.some(m => m.id === user.id) || eq.lider_id === user.id
      );
      
      if (minhaEquipe) {
        setEquipeUsuario(minhaEquipe);
      } else {
        setEquipeUsuario({ id: 'default', nome: user.name || 'Equipe Padrão' });
      }
    } catch (error) {
      console.error('Erro ao buscar equipe:', error);
      setEquipeUsuario({ id: 'default', nome: user.name || 'Equipe Padrão' });
    }
  };

  const obterLocalizacao = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocalizacao({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          toast.success('Localização capturada!', { duration: 2000 });
        },
        (error) => {
          console.error('Erro ao obter localização:', error);
          toast.warning('Não foi possível capturar a localização');
        }
      );
    }
  };

  const carregarDespesas = async () => {
    try {
      setLoadingDespesas(true);
      const response = await axios.get(`${API}/despesas-campo?limit=50`);
      setDespesas(response.data.despesas || []);
    } catch (error) {
      console.error('Erro ao carregar despesas:', error);
    } finally {
      setLoadingDespesas(false);
    }
  };

  const carregarEstatisticas = async () => {
    try {
      const response = await axios.get(`${API}/despesas-campo/estatisticas`);
      setStats(response.data);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const tiposDespesa = [
    {
      id: 'alimentacao',
      nome: 'Alimentação',
      icon: Utensils,
      cor: 'from-orange-500 to-orange-600',
    },
    {
      id: 'hospedagem',
      nome: 'Hospedagem',
      icon: Hotel,
      cor: 'from-purple-500 to-purple-600',
    },
    {
      id: 'combustivel',
      nome: 'Combustível',
      icon: Fuel,
      cor: 'from-red-500 to-red-600',
    },
    {
      id: 'outras',
      nome: 'Outras',
      icon: MoreHorizontal,
      cor: 'from-gray-500 to-gray-600',
    }
  ];

  const handleTipoClick = (tipo) => {
    setTipoSelecionado(tipo.id);
    setFormData({
      tipo: tipo.id,
      valor: '',
      descricao: '',
      data: new Date().toISOString().split('T')[0],
      quantidade_tecnicos: '1',
    });
    setComprovante(null);
  };

  const handleCameraClick = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const handleFileClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setComprovante(file);
      toast.success('Comprovante anexado!');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!comprovante) {
      toast.error('Por favor, anexe um comprovante!');
      return;
    }

    if (!localizacao) {
      toast.error('Aguardando captura de localização...');
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('tipo', formData.tipo);
      formDataToSend.append('valor', formData.valor);
      formDataToSend.append('quantidade_tecnicos', formData.quantidade_tecnicos);
      formDataToSend.append('data', new Date(formData.data).toISOString());
      formDataToSend.append('descricao', formData.descricao || `Despesa de ${tiposDespesa.find(t => t.id === formData.tipo)?.nome}`);
      formDataToSend.append('equipe_id', equipeUsuario?.id);
      formDataToSend.append('equipe_nome', equipeUsuario?.nome);
      formDataToSend.append('latitude', localizacao.latitude);
      formDataToSend.append('longitude', localizacao.longitude);
      formDataToSend.append('comprovante', comprovante);

      await axios.post(`${API}/despesas-campo`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Despesa lançada com sucesso!', { duration: 3000 });
      
      setTipoSelecionado(null);
      setComprovante(null);
      setFormData({
        tipo: '',
        valor: '',
        descricao: '',
        data: new Date().toISOString().split('T')[0],
        quantidade_tecnicos: '1',
      });

      carregarDespesas();
      carregarEstatisticas();

    } catch (error) {
      console.error('Erro ao lançar despesa:', error);
      toast.error('Erro ao lançar despesa');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pendente: <Badge className="bg-yellow-500"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>,
      aprovada: <Badge className="bg-green-500"><Check className="w-3 h-3 mr-1" />Aprovada</Badge>,
      rejeitada: <Badge className="bg-red-500"><XCircle className="w-3 h-3 mr-1" />Rejeitada</Badge>,
    };
    return badges[status] || <Badge>{status}</Badge>;
  };

  const getTipoNome = (tipo) => {
    const nomes = {
      alimentacao: 'Alimentação',
      hospedagem: 'Hospedagem',
      combustivel: 'Combustível',
      outras: 'Outras'
    };
    return nomes[tipo] || tipo;
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const tipoAtual = tiposDespesa.find(t => t.id === tipoSelecionado);

  if (!equipeUsuario) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 md:p-6">
      <div className="max-w-6xl mx-auto space-y-4 pb-6">
        
        <Tabs defaultValue="lancar" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-slate-800">
            <TabsTrigger value="lancar" className="data-[state=active]:bg-blue-600">Lançar Despesa</TabsTrigger>
            <TabsTrigger value="historico" className="data-[state=active]:bg-blue-600">Histórico</TabsTrigger>
          </TabsList>

          {/* ABA: LANÇAR DESPESA */}
          <TabsContent value="lancar" className="space-y-4 mt-4">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-4 shadow-xl">
              <div className="flex items-center justify-center gap-3">
                <Receipt className="w-6 h-6 md:w-8 md:h-8 text-white" />
                <h1 className="text-xl md:text-2xl font-bold text-white text-center">
                  LANÇAR DESPESA
                </h1>
              </div>
            </div>

            {/* Campo Equipe */}
            <Card className="bg-slate-800 border-slate-700 shadow-lg">
              <CardContent className="pt-4 pb-4">
                <div className="space-y-2">
                  <Label className="flex items-center text-slate-300 text-sm">
                    <Users className="w-4 h-4 mr-2 text-blue-400" />
                    Equipe
                  </Label>
                  <div className="bg-slate-700 border-2 border-slate-600 rounded-lg px-4 py-3 flex items-center justify-between">
                    <span className="text-white font-medium">{equipeUsuario.nome}</span>
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seleção do Tipo */}
            <Card className="bg-slate-800 border-slate-700 shadow-lg">
              <CardContent className="pt-4 pb-4">
                <Label className="flex items-center text-slate-300 text-sm mb-3">
                  <Receipt className="w-4 h-4 mr-2 text-blue-400" />
                  Tipo de Despesa
                </Label>
                
                <div className="grid grid-cols-2 gap-3">
                  {tiposDespesa.map((tipo) => {
                    const Icon = tipo.icon;
                    const isSelected = tipoSelecionado === tipo.id;
                    return (
                      <button
                        key={tipo.id}
                        type="button"
                        onClick={() => handleTipoClick(tipo)}
                        className={`
                          relative overflow-hidden rounded-xl p-4 transition-all duration-200
                          ${isSelected 
                            ? `bg-gradient-to-br ${tipo.cor} shadow-lg scale-105 ring-2 ring-white` 
                            : 'bg-slate-700 hover:bg-slate-600 shadow active:scale-95'
                          }
                        `}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <Icon className={`w-8 h-8 md:w-10 md:h-10 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                          <span className={`font-medium text-xs md:text-sm ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                            {tipo.nome}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Formulário */}
            {tipoSelecionado && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Card className="bg-slate-800 border-slate-700 shadow-lg">
                  <CardHeader className={`bg-gradient-to-r ${tipoAtual.cor} p-3`}>
                    <CardTitle className="text-white flex items-center text-base md:text-lg">
                      {React.createElement(tipoAtual.icon, { className: "w-5 h-5 mr-2" })}
                      {tipoAtual.nome}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 pb-4 space-y-4">
                    
                    <div>
                      <Label className="text-slate-300 flex items-center mb-2 text-sm">
                        <Users className="w-4 h-4 mr-2" />
                        Quantidade de Técnicos
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        value={formData.quantidade_tecnicos}
                        onChange={(e) => setFormData({...formData, quantidade_tecnicos: e.target.value})}
                        placeholder="1"
                        required
                        className="bg-slate-700 border-slate-600 text-white h-12 text-base"
                      />
                    </div>

                    <div>
                      <Label className="text-slate-300 flex items-center mb-2 text-sm">
                        <DollarSign className="w-4 h-4 mr-2" />
                        Valor Total (R$)
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.valor}
                        onChange={(e) => setFormData({...formData, valor: e.target.value})}
                        placeholder="0,00"
                        required
                        className="bg-slate-700 border-slate-600 text-white h-12 text-lg font-semibold"
                      />
                    </div>

                    {tipoSelecionado === 'outras' && (
                      <div>
                        <Label className="text-slate-300 flex items-center mb-2 text-sm">
                          <Receipt className="w-4 h-4 mr-2" />
                          Descrição
                        </Label>
                        <Textarea
                          value={formData.descricao}
                          onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                          placeholder="Descreva o tipo de despesa..."
                          rows={3}
                          required
                          className="bg-slate-700 border-slate-600 text-white text-base"
                        />
                      </div>
                    )}

                    <div>
                      <Label className="text-slate-300 mb-2 text-sm block">Data</Label>
                      <Input
                        type="date"
                        value={formData.data}
                        onChange={(e) => setFormData({...formData, data: e.target.value})}
                        required
                        className="bg-slate-700 border-slate-600 text-white h-12"
                      />
                    </div>

                    <div>
                      <Label className="text-slate-300 flex items-center mb-2 text-sm">
                        <Camera className="w-4 h-4 mr-2" />
                        Comprovante *
                      </Label>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          ref={cameraInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          onClick={handleCameraClick}
                          variant="outline"
                          className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600 h-20 flex-col gap-2"
                        >
                          <Camera className="w-8 h-8" />
                          <span className="text-xs">Tirar foto</span>
                        </Button>

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          onClick={handleFileClick}
                          variant="outline"
                          className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600 h-20 flex-col gap-2"
                        >
                          <Upload className="w-8 h-8" />
                          <span className="text-xs">Carregar arquivo</span>
                        </Button>
                      </div>
                      {comprovante && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-green-400 bg-green-900/20 p-2 rounded">
                          <CheckCircle2 className="h-4 w-4" />
                          <span className="truncate">{comprovante.name}</span>
                        </div>
                      )}
                    </div>

                    {localizacao && (
                      <div className="flex items-center gap-2 text-sm text-green-400 bg-green-900/20 p-3 rounded-lg">
                        <MapPin className="h-4 w-4" />
                        <span>Localização capturada</span>
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <Button
                        type="button"
                        onClick={() => setTipoSelecionado(null)}
                        variant="outline"
                        className="flex-1 bg-slate-700 border-slate-600 text-white hover:bg-slate-600 h-12"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        disabled={loading}
                        className={`flex-1 bg-gradient-to-r ${tipoAtual.cor} hover:opacity-90 text-white h-12 font-semibold`}
                      >
                        {loading ? 'Salvando...' : 'Salvar Despesa'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            )}
          </TabsContent>

          {/* ABA: HISTÓRICO */}
          <TabsContent value="historico" className="space-y-4 mt-4">
            {/* Estatísticas */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-4 pb-4">
                    <div className="text-xs text-slate-400">Total</div>
                    <div className="text-lg md:text-xl font-bold text-blue-400">{formatCurrency(stats.total_valor)}</div>
                    <div className="text-xs text-slate-500">{stats.total_despesas} despesa(s)</div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-4 pb-4">
                    <div className="text-xs text-slate-400">Pendentes</div>
                    <div className="text-lg md:text-xl font-bold text-yellow-400">{formatCurrency(stats.pendentes.total)}</div>
                    <div className="text-xs text-slate-500">{stats.pendentes.count} despesa(s)</div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-4 pb-4">
                    <div className="text-xs text-slate-400">Aprovadas</div>
                    <div className="text-lg md:text-xl font-bold text-green-400">{formatCurrency(stats.aprovadas.total)}</div>
                    <div className="text-xs text-slate-500">{stats.aprovadas.count} despesa(s)</div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-4 pb-4">
                    <div className="text-xs text-slate-400">Rejeitadas</div>
                    <div className="text-lg md:text-xl font-bold text-red-400">{formatCurrency(stats.rejeitadas.total)}</div>
                    <div className="text-xs text-slate-500">{stats.rejeitadas.count} despesa(s)</div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Lista de Despesas */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader className="p-4">
                <CardTitle className="text-white text-base md:text-lg">Despesas Lançadas</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {loadingDespesas ? (
                  <div className="text-center py-8 text-slate-400">Carregando...</div>
                ) : despesas.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">Nenhuma despesa lançada</div>
                ) : (
                  <div className="space-y-3">
                    {despesas.map((despesa) => (
                      <Card key={despesa.id} className="bg-slate-700 border-slate-600">
                        <CardContent className="p-3">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <div className="text-sm font-semibold text-white">{getTipoNome(despesa.tipo)}</div>
                              <div className="text-xs text-slate-400">{formatDate(despesa.data)}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-white">{formatCurrency(despesa.valor)}</div>
                              {getStatusBadge(despesa.status)}
                            </div>
                          </div>
                          
                          <div className="text-xs text-slate-400 space-y-1">
                            <div className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              <span>{despesa.quantidade_tecnicos} técnico(s)</span>
                            </div>
                            {despesa.equipe_nome && (
                              <div className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                <span>{despesa.equipe_nome}</span>
                              </div>
                            )}
                            {despesa.comprovante_base64 && (
                              <div className="flex items-center gap-1 text-green-400">
                                <ImageIcon className="w-3 h-3" />
                                <span>Comprovante anexado</span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CusteioDespesas;
