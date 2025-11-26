import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Utensils, Hotel, Fuel, MoreHorizontal, Receipt, DollarSign, Camera, Upload, MapPin, Users, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CusteioDespesas = ({ user }) => {
  const [tipoSelecionado, setTipoSelecionado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [localizacao, setLocalizacao] = useState(null);
  const [comprovante, setComprovante] = useState(null);
  const [equipeUsuario, setEquipeUsuario] = useState(null);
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
  }, []);

  const obterEquipeUsuario = async () => {
    try {
      // Buscar a equipe do usuário logado
      const response = await axios.get(`${API}/equipes`);
      const equipes = response.data || [];
      
      // Encontrar a equipe que contém o usuário atual
      const minhaEquipe = equipes.find(eq => 
        eq.membros?.some(m => m.id === user.id) || eq.lider_id === user.id
      );
      
      if (minhaEquipe) {
        setEquipeUsuario(minhaEquipe);
      } else {
        // Se não encontrar equipe específica, criar uma equipe padrão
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

    // Validações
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
      const despesaData = {
        tipo: formData.tipo,
        valor: parseFloat(formData.valor),
        quantidade_tecnicos: parseInt(formData.quantidade_tecnicos),
        data: new Date(formData.data).toISOString(),
        usuario_id: user.id,
        usuario_nome: user.name,
        equipe_id: equipeUsuario?.id,
        equipe_nome: equipeUsuario?.nome,
        latitude: localizacao?.latitude,
        longitude: localizacao?.longitude,
        descricao: formData.descricao || `Despesa de ${tiposDespesa.find(t => t.id === formData.tipo)?.nome}`,
      };

      // TODO: Implementar upload do comprovante
      // const formDataUpload = new FormData();
      // formDataUpload.append('comprovante', comprovante);
      // formDataUpload.append('despesa', JSON.stringify(despesaData));

      await axios.post(`${API}/despesas-campo`, despesaData);

      toast.success('Despesa lançada com sucesso!', { duration: 3000 });
      
      // Resetar formulário
      setTipoSelecionado(null);
      setComprovante(null);
      setFormData({
        tipo: '',
        valor: '',
        descricao: '',
        data: new Date().toISOString().split('T')[0],
        quantidade_tecnicos: '1',
      });

    } catch (error) {
      console.error('Erro ao lançar despesa:', error);
      toast.error('Erro ao lançar despesa');
    } finally {
      setLoading(false);
    }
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
      <div className="max-w-2xl mx-auto space-y-4 pb-6">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-center">
            <Receipt className="w-8 h-8 text-white mr-3" />
            <h1 className="text-2xl md:text-3xl font-bold text-white text-center">
              ESCOLHA O TIPO DE DESPESA
            </h1>
          </div>
        </div>

        {/* Campo Equipe */}
        <Card className="bg-slate-800 border-slate-700 shadow-xl">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <Label className="flex items-center text-slate-300 text-lg">
                <Users className="w-5 h-5 mr-2 text-blue-400" />
                Equipe
              </Label>
              <div className="relative">
                <Select 
                  value={formData.equipe_id} 
                  onValueChange={(value) => setFormData({...formData, equipe_id: value})}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white h-14 text-lg">
                    <SelectValue placeholder="Selecione a equipe" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipes.map(equipe => (
                      <SelectItem key={equipe.id} value={equipe.id}>
                        {equipe.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Seleção do Tipo de Despesa */}
        <Card className="bg-slate-800 border-slate-700 shadow-xl">
          <CardContent className="pt-6">
            <Label className="flex items-center text-slate-300 text-lg mb-4">
              <Receipt className="w-5 h-5 mr-2 text-blue-400" />
              Tipo de Despesa
            </Label>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {tiposDespesa.map((tipo) => {
                const Icon = tipo.icon;
                const isSelected = tipoSelecionado === tipo.id;
                return (
                  <button
                    key={tipo.id}
                    onClick={() => handleTipoClick(tipo)}
                    className={`
                      relative overflow-hidden rounded-xl p-6 transition-all duration-300
                      ${isSelected 
                        ? `bg-gradient-to-br ${tipo.cor} shadow-2xl scale-105 ring-4 ring-blue-400` 
                        : 'bg-slate-700 hover:bg-slate-600 shadow-lg hover:scale-102'
                      }
                    `}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <Icon className={`w-12 h-12 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                      <span className={`font-semibold text-base ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                        {tipo.nome}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Formulário Condicional */}
        {tipoSelecionado && (
          <form onSubmit={handleSubmit}>
            <Card className="bg-slate-800 border-slate-700 shadow-xl">
              <CardHeader className={`bg-gradient-to-r ${tipoAtual.cor} rounded-t-xl`}>
                <CardTitle className="text-white flex items-center text-xl">
                  {React.createElement(tipoAtual.icon, { className: "w-6 h-6 mr-2" })}
                  Detalhes - {tipoAtual.nome}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                
                {/* Campos comuns para Alimentação e Hospedagem */}
                {(tipoSelecionado === 'alimentacao' || tipoSelecionado === 'hospedagem') && (
                  <>
                    {tipoSelecionado === 'alimentacao' && (
                      <div>
                        <Label className="text-slate-300 flex items-center mb-2">
                          <Users className="w-4 h-4 mr-2" />
                          Quantidade de Técnicos
                        </Label>
                        <Input
                          type="number"
                          value={formData.quantidade_tecnicos}
                          onChange={(e) => setFormData({...formData, quantidade_tecnicos: e.target.value})}
                          placeholder="0"
                          className="bg-slate-700 border-slate-600 text-white h-12 text-lg"
                        />
                      </div>
                    )}

                    <div>
                      <Label className="text-slate-300 flex items-center mb-2">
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
                        className="bg-slate-700 border-slate-600 text-white h-12 text-lg"
                      />
                      <p className="text-xs text-slate-500 mt-1">R$</p>
                    </div>
                  </>
                )}

                {/* Campos específicos para Combustível */}
                {tipoSelecionado === 'combustivel' && (
                  <>
                    <div>
                      <Label className="text-slate-300 mb-2">Veículo</Label>
                      <Select 
                        value={formData.veiculo_id} 
                        onValueChange={(value) => setFormData({...formData, veiculo_id: value})}
                        required
                      >
                        <SelectTrigger className="bg-slate-700 border-slate-600 text-white h-12">
                          <SelectValue placeholder="Selecione o veículo" />
                        </SelectTrigger>
                        <SelectContent>
                          {veiculos.map(veiculo => (
                            <SelectItem key={veiculo.id} value={veiculo.id}>
                              {veiculo.placa} - {veiculo.modelo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-slate-300 flex items-center mb-2">
                        <MapPin className="w-4 h-4 mr-2" />
                        KM Atual
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.km_atual}
                        onChange={(e) => setFormData({...formData, km_atual: e.target.value})}
                        placeholder="0"
                        required
                        className="bg-slate-700 border-slate-600 text-white h-12"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300 flex items-center mb-2">
                          <DollarSign className="w-4 h-4 mr-2" />
                          Preço/Litro (R$)
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={formData.preco_litro}
                          onChange={(e) => setFormData({...formData, preco_litro: e.target.value})}
                          placeholder="0,00"
                          required
                          className="bg-slate-700 border-slate-600 text-white h-12"
                        />
                        <p className="text-xs text-slate-500 mt-1">R$</p>
                      </div>

                      <div>
                        <Label className="text-slate-300 flex items-center mb-2">
                          <Fuel className="w-4 h-4 mr-2" />
                          Litros Abastecidos
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={formData.litros_abastecidos}
                          onChange={(e) => setFormData({...formData, litros_abastecidos: e.target.value})}
                          placeholder="0,00"
                          required
                          className="bg-slate-700 border-slate-600 text-white h-12"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-slate-300 flex items-center mb-2">
                        <DollarSign className="w-4 h-4 mr-2" />
                        Valor Total (R$)
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.valor}
                        readOnly
                        className="bg-slate-600 border-slate-600 text-white h-12 text-lg font-bold"
                      />
                      <p className="text-xs text-slate-500 mt-1">R$</p>
                    </div>
                  </>
                )}

                {/* Campo Descrição (para todos os tipos) */}
                <div>
                  <Label className="text-slate-300 flex items-center mb-2">
                    <FileText className="w-4 h-4 mr-2" />
                    Descrição
                  </Label>
                  <Textarea
                    value={formData.descricao}
                    onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                    placeholder="Descreva a despesa..."
                    rows={4}
                    required
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>

                {/* Outras Despesas - Campo adicional de descrição */}
                {tipoSelecionado === 'outras' && (
                  <div>
                    <Label className="text-slate-300 flex items-center mb-2">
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
                      className="bg-slate-700 border-slate-600 text-white h-12 text-lg"
                    />
                    <p className="text-xs text-slate-500 mt-1">R$</p>
                  </div>
                )}

                {/* Data */}
                <div>
                  <Label className="text-slate-300 flex items-center mb-2">
                    <Calendar className="w-4 h-4 mr-2" />
                    Data
                  </Label>
                  <Input
                    type="date"
                    value={formData.data}
                    onChange={(e) => setFormData({...formData, data: e.target.value})}
                    required
                    className="bg-slate-700 border-slate-600 text-white h-12"
                  />
                </div>

                {/* Upload Comprovante */}
                <div>
                  <Label className="text-slate-300 flex items-center mb-2">
                    <Camera className="w-4 h-4 mr-2" />
                    Comprovante
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600 h-24"
                    >
                      <div className="flex flex-col items-center">
                        <Camera className="w-8 h-8 mb-2" />
                        <span className="text-sm">Tirar foto</span>
                      </div>
                    </Button>
                    <label className="relative cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <div className="bg-slate-700 border-2 border-dashed border-slate-600 rounded-lg hover:bg-slate-600 h-24 flex flex-col items-center justify-center">
                        <Upload className="w-8 h-8 mb-2 text-slate-400" />
                        <span className="text-sm text-slate-300">Carregar arquivo</span>
                      </div>
                    </label>
                  </div>
                  {comprovante && (
                    <p className="text-xs text-green-400 mt-2">✓ {comprovante.name}</p>
                  )}
                  <p className="text-xs text-slate-500 mt-2">
                    {comprovante ? 'Arquivo selecionado' : 'Nenhum arquivo selecionado'}
                  </p>
                </div>

                {/* Localização */}
                {localizacao && (
                  <div className="flex items-center gap-2 text-sm text-green-400 bg-green-900/20 p-3 rounded-lg">
                    <MapPin className="h-4 w-4" />
                    <span>Localização capturada</span>
                  </div>
                )}

                {/* Botões de Ação */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTipoSelecionado(null)}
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
      </div>
    </div>
  );
};

export default CusteioDespesas;
