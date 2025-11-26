import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Truck, PlayCircle, StopCircle, MapPin, AlertCircle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Jornadas = ({ user }) => {
  const [veiculos, setVeiculos] = useState([]);
  const [jornadas, setJornadas] = useState([]);
  const [jornadaAtiva, setJornadaAtiva] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogCheckin, setDialogCheckin] = useState(false);
  const [dialogCheckout, setDialogCheckout] = useState(false);
  const [veiculoSelecionado, setVeiculoSelecionado] = useState(null);
  
  const [formCheckin, setFormCheckin] = useState({
    veiculo_id: '',
    calibracao_pneus: false,
    nivel_agua_radiador: false,
    nivel_oleo: false,
    farois_lanternas: false,
    km_inicial: '',
    observacoes: ''
  });

  const [formCheckout, setFormCheckout] = useState({
    km_final: '',
    ocorrencias: ''
  });

  useEffect(() => {
    carregarDados();
    // Atualizar localização a cada 30 segundos se houver jornada ativa
    const interval = setInterval(() => {
      if (jornadaAtiva) {
        atualizarLocalizacao();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [jornadaAtiva]);

  const carregarDados = async () => {
    try {
      const [veiculosRes, jornadasRes] = await Promise.all([
        axios.get(`${API_URL}/api/veiculos`),
        axios.get(`${API_URL}/api/jornadas?ativa=true`)
      ]);
      
      setVeiculos(veiculosRes.data.filter(v => v.status === 'disponivel'));
      
      // Verificar se usuário tem jornada ativa
      const minhaJornada = jornadasRes.data.find(j => j.motorista_id === user.id);
      setJornadaAtiva(minhaJornada || null);
      
      // Carregar todas as jornadas (histórico)
      const todasJornadas = await axios.get(`${API_URL}/api/jornadas`);
      setJornadas(todasJornadas.data.filter(j => j.motorista_id === user.id));
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const atualizarLocalizacao = () => {
    if (navigator.geolocation && jornadaAtiva) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            await axios.post(`${API_URL}/api/jornadas/${jornadaAtiva.id}/localizacao`, {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            });
            console.log('Localização atualizada');
          } catch (error) {
            console.error('Erro ao atualizar localização:', error);
          }
        },
        (error) => {
          console.error('Erro ao obter localização:', error);
        }
      );
    }
  };

  const handleCheckin = async (e) => {
    e.preventDefault();
    
    // Validar checklist
    if (!formCheckin.calibracao_pneus || !formCheckin.nivel_agua_radiador || 
        !formCheckin.nivel_oleo || !formCheckin.farois_lanternas) {
      toast.error('Por favor, complete todos os itens do checklist');
      return;
    }

    if (!formCheckin.km_inicial) {
      toast.error('Informe o KM inicial');
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/api/jornadas/iniciar`, {
        veiculo_id: veiculoSelecionado.id,
        checklist: {
          calibracao_pneus: formCheckin.calibracao_pneus,
          nivel_agua_radiador: formCheckin.nivel_agua_radiador,
          nivel_oleo: formCheckin.nivel_oleo,
          farois_lanternas: formCheckin.farois_lanternas,
          km_inicial: parseFloat(formCheckin.km_inicial),
          observacoes: formCheckin.observacoes
        }
      });
      
      toast.success('Check-in realizado com sucesso!');
      setDialogCheckin(false);
      setFormCheckin({
        veiculo_id: '',
        calibracao_pneus: false,
        nivel_agua_radiador: false,
        nivel_oleo: false,
        farois_lanternas: false,
        km_inicial: '',
        observacoes: ''
      });
      carregarDados();
      
      // Iniciar captura de localização
      atualizarLocalizacao();
    } catch (error) {
      console.error('Erro ao fazer check-in:', error);
      toast.error(error.response?.data?.detail || 'Erro ao fazer check-in');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    
    if (!formCheckout.km_final) {
      toast.error('Informe o KM final');
      return;
    }

    const kmFinal = parseFloat(formCheckout.km_final);
    if (kmFinal < jornadaAtiva.km_inicial) {
      toast.error('KM final não pode ser menor que KM inicial');
      return;
    }

    try {
      await axios.post(`${API_URL}/api/jornadas/${jornadaAtiva.id}/finalizar`, {
        km_final: kmFinal,
        ocorrencias: formCheckout.ocorrencias
      });
      
      toast.success('Check-out realizado com sucesso!');
      setDialogCheckout(false);
      setFormCheckout({ km_final: '', ocorrencias: '' });
      setJornadaAtiva(null);
      carregarDados();
    } catch (error) {
      console.error('Erro ao fazer check-out:', error);
      toast.error(error.response?.data?.detail || 'Erro ao fazer check-out');
    }
  };

  const formatarData = (dataISO) => {
    if (!dataISO) return '-';
    const data = new Date(dataISO);
    return data.toLocaleString('pt-BR');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900">Minhas Jornadas</h1>
      </div>

      {/* Jornada Ativa */}
      {jornadaAtiva ? (
        <Card className="border-green-500 border-2">
          <CardHeader>
            <CardTitle className="flex items-center text-green-700">
              <PlayCircle className="h-6 w-6 mr-2" />
              Jornada Ativa
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-slate-600">Veículo</div>
                  <div className="text-lg font-bold">{jornadaAtiva.veiculo_placa}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600">Início</div>
                  <div className="text-lg font-semibold">{formatarData(jornadaAtiva.data_inicio)}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600">KM Inicial</div>
                  <div className="text-lg font-semibold">{jornadaAtiva.km_inicial.toLocaleString('pt-BR')}</div>
                </div>
                <div>
                  <div className="text-sm text-slate-600">Checklist</div>
                  <div className="flex gap-1">
                    {jornadaAtiva.checklist_inicio.calibracao_pneus && <CheckCircle className="h-4 w-4 text-green-600" />}
                    {jornadaAtiva.checklist_inicio.nivel_agua_radiador && <CheckCircle className="h-4 w-4 text-green-600" />}
                    {jornadaAtiva.checklist_inicio.nivel_oleo && <CheckCircle className="h-4 w-4 text-green-600" />}
                    {jornadaAtiva.checklist_inicio.farois_lanternas && <CheckCircle className="h-4 w-4 text-green-600" />}
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button 
                  variant="destructive" 
                  onClick={() => setDialogCheckout(true)}
                  className="flex-1"
                >
                  <StopCircle className="h-4 w-4 mr-2" />
                  Finalizar Jornada (Check-out)
                </Button>
                <Button 
                  variant="outline" 
                  onClick={atualizarLocalizacao}
                  title="Atualizar localização manualmente"
                >
                  <MapPin className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Iniciar Nova Jornada</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-600 mb-4">
              Selecione um veículo disponível para iniciar sua jornada de trabalho
            </p>
            
            {veiculos.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <AlertCircle className="h-12 w-12 mx-auto mb-2 text-slate-400" />
                <p>Nenhum veículo disponível no momento</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {veiculos.map(veiculo => (
                  <Card key={veiculo.id} className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      setVeiculoSelecionado(veiculo);
                      setFormCheckin({...formCheckin, veiculo_id: veiculo.id, km_inicial: veiculo.km_atual});
                      setDialogCheckin(true);
                    }}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                          <Truck className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{veiculo.placa}</h3>
                          <p className="text-sm text-slate-600">{veiculo.modelo}</p>
                        </div>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Ano:</span>
                          <span className="font-semibold">{veiculo.ano}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">KM Atual:</span>
                          <span className="font-semibold">{veiculo.km_atual.toLocaleString('pt-BR')}</span>
                        </div>
                      </div>
                      <Button className="w-full mt-4" size="sm">
                        <PlayCircle className="h-4 w-4 mr-2" />
                        Iniciar Jornada
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Histórico de Jornadas */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Jornadas</CardTitle>
        </CardHeader>
        <CardContent>
          {jornadas.length === 0 ? (
            <p className="text-center text-slate-500 py-4">Nenhuma jornada registrada</p>
          ) : (
            <div className="space-y-3">
              {jornadas.slice(0, 10).map(jornada => (
                <div key={jornada.id} className={`p-4 rounded border ${jornada.ativa ? 'border-green-500 bg-green-50' : 'border-slate-200'}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold">{jornada.veiculo_placa}</h4>
                        {jornada.ativa && <Badge className="bg-green-500">Ativa</Badge>}
                        {jornada.tem_ocorrencia_anormal && <Badge variant="destructive">Ocorrência</Badge>}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-slate-600">Início: </span>
                          <span className="font-semibold">{formatarData(jornada.data_inicio)}</span>
                        </div>
                        {jornada.data_fim && (
                          <div>
                            <span className="text-slate-600">Fim: </span>
                            <span className="font-semibold">{formatarData(jornada.data_fim)}</span>
                          </div>
                        )}
                        <div>
                          <span className="text-slate-600">KM: </span>
                          <span className="font-semibold">
                            {jornada.km_inicial.toLocaleString('pt-BR')} 
                            {jornada.km_final && ` → ${jornada.km_final.toLocaleString('pt-BR')}`}
                          </span>
                        </div>
                        {jornada.km_rodados && (
                          <div>
                            <span className="text-slate-600">Rodados: </span>
                            <span className="font-semibold text-blue-600">{jornada.km_rodados.toLocaleString('pt-BR')} km</span>
                          </div>
                        )}
                      </div>
                      {jornada.ocorrencias && (
                        <div className="mt-2 text-sm">
                          <span className="text-slate-600">Ocorrências: </span>
                          <span className={jornada.tem_ocorrencia_anormal ? 'text-red-600 font-semibold' : ''}>
                            {jornada.ocorrencias}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Check-in */}
      <Dialog open={dialogCheckin} onOpenChange={setDialogCheckin}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Check-in - {veiculoSelecionado?.placa}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleCheckin} className="space-y-4">
            <div className="space-y-3 p-4 bg-slate-50 rounded">
              <h3 className="font-semibold mb-2">Checklist Obrigatório</h3>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="calibracao"
                  checked={formCheckin.calibracao_pneus}
                  onChange={(e) => setFormCheckin({...formCheckin, calibracao_pneus: e.target.checked})}
                  className="w-5 h-5"
                />
                <Label htmlFor="calibracao" className="cursor-pointer">Calibração dos pneus OK</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="agua"
                  checked={formCheckin.nivel_agua_radiador}
                  onChange={(e) => setFormCheckin({...formCheckin, nivel_agua_radiador: e.target.checked})}
                  className="w-5 h-5"
                />
                <Label htmlFor="agua" className="cursor-pointer">Nível de água do radiador OK</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="oleo"
                  checked={formCheckin.nivel_oleo}
                  onChange={(e) => setFormCheckin({...formCheckin, nivel_oleo: e.target.checked})}
                  className="w-5 h-5"
                />
                <Label htmlFor="oleo" className="cursor-pointer">Nível de óleo OK</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="farois"
                  checked={formCheckin.farois_lanternas}
                  onChange={(e) => setFormCheckin({...formCheckin, farois_lanternas: e.target.checked})}
                  className="w-5 h-5"
                />
                <Label htmlFor="farois" className="cursor-pointer">Faróis e lanternas funcionando</Label>
              </div>
            </div>
            
            <div>
              <Label htmlFor="km_inicial">KM Inicial *</Label>
              <Input
                id="km_inicial"
                type="number"
                value={formCheckin.km_inicial}
                onChange={(e) => setFormCheckin({...formCheckin, km_inicial: e.target.value})}
                required
                placeholder="0"
              />
            </div>
            
            <div>
              <Label htmlFor="observacoes_checkin">Observações</Label>
              <textarea
                id="observacoes_checkin"
                value={formCheckin.observacoes}
                onChange={(e) => setFormCheckin({...formCheckin, observacoes: e.target.value})}
                className="w-full p-2 border rounded"
                rows="3"
                placeholder="Alguma observação sobre o veículo?"
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogCheckin(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                <PlayCircle className="h-4 w-4 mr-2" />
                Iniciar Jornada
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Check-out */}
      <Dialog open={dialogCheckout} onOpenChange={setDialogCheckout}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Check-out - {jornadaAtiva?.veiculo_placa}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="p-4 bg-blue-50 rounded">
              <div className="text-sm text-slate-600 mb-1">KM Inicial:</div>
              <div className="text-2xl font-bold text-blue-600">{jornadaAtiva?.km_inicial.toLocaleString('pt-BR')}</div>
            </div>
            
            <div>
              <Label htmlFor="km_final">KM Final *</Label>
              <Input
                id="km_final"
                type="number"
                value={formCheckout.km_final}
                onChange={(e) => setFormCheckout({...formCheckout, km_final: e.target.value})}
                required
                placeholder="0"
                min={jornadaAtiva?.km_inicial}
              />
              <p className="text-xs text-slate-500 mt-1">
                KM rodados: {formCheckout.km_final ? (parseFloat(formCheckout.km_final) - (jornadaAtiva?.km_inicial || 0)).toLocaleString('pt-BR') : '-'}
              </p>
            </div>
            
            <div>
              <Label htmlFor="ocorrencias">Ocorrências</Label>
              <textarea
                id="ocorrencias"
                value={formCheckout.ocorrencias}
                onChange={(e) => setFormCheckout({...formCheckout, ocorrencias: e.target.value})}
                className="w-full p-2 border rounded"
                rows="4"
                placeholder="Houve alguma ocorrência durante a jornada? (acidentes, problemas mecânicos, multas, etc.)"
              />
              <p className="text-xs text-slate-500 mt-1">
                ⚠️ Palavras como "problema", "defeito", "multa", "acidente" criarão um alerta para o gestor
              </p>
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogCheckout(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" className="flex-1">
                <StopCircle className="h-4 w-4 mr-2" />
                Finalizar Jornada
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Jornadas;
