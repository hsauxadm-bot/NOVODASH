import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Navigation, Play, Pause, CheckCircle, MapPin, Wifi, WifiOff, Battery } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TecnicoApp = ({ user }) => {
  const [ordens, setOrdens] = useState([]);
  const [selectedOS, setSelectedOS] = useState(null);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [checklist, setChecklist] = useState({
    items: [
      { item: 'Verificação de vazamentos', status: 'na' },
      { item: 'Pressão do sistema', status: 'na' },
      { item: 'Estado das conexões', status: 'na' },
      { item: 'Teste de segurança', status: 'na' },
    ],
    observacoes: ''
  });
  const [loading, setLoading] = useState(true);

  // Estados de rastreamento GPS
  const [rastreamentoAtivo, setRastreamentoAtivo] = useState(false);
  const [localizacao, setLocalizacao] = useState(null);
  const [precisao, setPrecisao] = useState(null);
  const [ultimoEnvio, setUltimoEnvio] = useState(null);
  const [dispositivoId, setDispositivoId] = useState(null);
  const [conectado, setConectado] = useState(false);
  const [bateria, setBateria] = useState(null);
  const watchIdRef = useRef(null);
  const wsRef = useRef(null);
  const batteryIntervalRef = useRef(null);
  const dispositivoIdRef = useRef(null); // REF para acesso imediato

  useEffect(() => {
    fetchOrdens();
    inicializarRastreamento();
    
    return () => {
      pararRastreamento();
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (batteryIntervalRef.current) {
        clearInterval(batteryIntervalRef.current);
      }
    };
  }, []);

  const fetchOrdens = async () => {
    try {
      const response = await axios.get(`${API}/os`);
      // Only show OS assigned to this technician and not completed
      const minhasOS = response.data.filter(os => 
        os.tecnico_id === user.id && !['concluida', 'faturada'].includes(os.status)
      );
      setOrdens(minhasOS);
    } catch (error) {
      console.error('Error fetching OS:', error);
      toast.error('Erro ao carregar ordens');
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // FUNÇÕES DE RASTREAMENTO GPS
  // ========================================

  const inicializarRastreamento = async () => {
    try {
      console.log('🔄 Inicializando rastreamento...');
      
      // Buscar equipe do usuário
      const equipeId = await buscarEquipeDoUsuario();
      if (!equipeId) {
        console.error('❌ Usuário não está em uma equipe');
        return;
      }

      console.log('✅ Equipe encontrada:', equipeId);

      // Buscar ou criar dispositivo e AGUARDAR retorno do ID
      const deviceId = await buscarOuCriarDispositivo(equipeId);
      
      if (!deviceId) {
        console.error('❌ Dispositivo não foi criado - rastreamento não pode iniciar');
        return;
      }

      console.log('✅ Dispositivo pronto:', deviceId);
      
      // Forçar update do state e aguardar
      setDispositivoId(deviceId);
      await new Promise(resolve => setTimeout(resolve, 500));

      // Iniciar rastreamento automático
      console.log('📍 Iniciando GPS...');
      iniciarRastreamentoGPS();

      // Conectar WebSocket
      console.log('🌐 Conectando WebSocket...');
      conectarWebSocket(equipeId);

      // Monitorar bateria
      console.log('🔋 Monitorando bateria...');
      atualizarBateria();
      batteryIntervalRef.current = setInterval(atualizarBateria, 60000);
      
      console.log('✅ Rastreamento inicializado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao inicializar rastreamento:', error);
    }
  };

  const buscarEquipeDoUsuario = async () => {
    try {
      const response = await axios.get(`${API}/equipes`, { withCredentials: false });
      
      // Procurar equipe pelo EMAIL do usuário (mais confiável)
      const minhaEquipe = response.data.find(equipe =>
        equipe.email === user.email
      );
      
      // Fallback: procurar nos técnicos ou membros pelo nome
      if (!minhaEquipe) {
        const equipePorNome = response.data.find(equipe =>
          equipe.tecnicos?.some(tec => tec.nome === user.name) ||
          equipe.membros?.some(membro => membro.nome === user.name)
        );
        return equipePorNome?.id || null;
      }
      
      return minhaEquipe?.id || null;
    } catch (error) {
      console.error('Erro ao buscar equipe:', error);
      return null;
    }
  };

  const buscarOuCriarDispositivo = async (equipeId) => {
    try {
      // Tentar buscar dispositivo existente
      const response = await axios.get(`${API}/rastreamento/equipe/dispositivo/${equipeId}`, {
        withCredentials: false
      });
      const deviceId = response.data.id;
      setDispositivoId(deviceId);
      dispositivoIdRef.current = deviceId; // Salvar na ref também
      console.log('✅ Dispositivo encontrado:', deviceId);
      return deviceId;
    } catch (error) {
      if (error.response?.status === 404) {
        // Criar novo dispositivo
        const deviceId = await criarDispositivo(equipeId);
        return deviceId;
      }
      console.error('❌ Erro ao buscar dispositivo:', error);
      return null;
    }
  };

  const criarDispositivo = async (equipeId) => {
    try {
      const userAgent = navigator.userAgent;
      const modelo = /Android/.test(userAgent) ? 'Android' : 
                    /iPhone|iPad/.test(userAgent) ? 'iOS' : 'Web';
      
      const response = await axios.post(`${API}/rastreamento/equipe/dispositivo`, {
        equipe_id: equipeId,
        numero_celular: user.email || 'N/A',
        modelo: modelo,
        sistema_operacional: navigator.platform
      }, {
        withCredentials: false
      });

      const deviceId = response.data.id;
      setDispositivoId(deviceId);
      dispositivoIdRef.current = deviceId; // Salvar na ref também
      console.log('✅ Dispositivo criado:', deviceId);
      return deviceId;
    } catch (error) {
      console.error('❌ Erro ao criar dispositivo:', error);
      return null;
    }
  };

  const iniciarRastreamentoGPS = () => {
    if (!navigator.geolocation) {
      console.error('Geolocalização não suportada');
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    // Obter posição inicial
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          precisao: position.coords.accuracy,
          altitude: position.coords.altitude,
          velocidade: position.coords.speed,
          direcao: position.coords.heading
        };
        
        setLocalizacao(coords);
        setPrecisao(position.coords.accuracy);
        setRastreamentoAtivo(true);
        setConectado(true);
        
        // Enviar primeira localização
        enviarLocalizacao(coords);
      },
      (error) => {
        console.error('Erro ao obter localização:', error);
        setConectado(false);
      },
      options
    );

    // Monitorar posição continuamente
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          precisao: position.coords.accuracy,
          altitude: position.coords.altitude,
          velocidade: position.coords.speed,
          direcao: position.coords.heading
        };
        
        setLocalizacao(coords);
        setPrecisao(position.coords.accuracy);
        setConectado(true);
        
        // Enviar localização a cada 30 segundos
        const agora = Date.now();
        if (!ultimoEnvio || (agora - ultimoEnvio > 30000)) {
          enviarLocalizacao(coords);
        }
      },
      (error) => {
        console.error('Erro ao monitorar localização:', error);
        setConectado(false);
      },
      options
    );
  };

  const pararRastreamento = () => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setRastreamentoAtivo(false);
  };

  const enviarLocalizacao = async (coords) => {
    const deviceId = dispositivoIdRef.current; // Usar REF em vez de state
    
    if (!deviceId) {
      console.error('❌ Não pode enviar localização: dispositivoId não está definido');
      console.error('State:', dispositivoId, 'Ref:', dispositivoIdRef.current);
      return;
    }

    try {
      console.log('📡 Enviando localização...', {
        dispositivo_id: deviceId,
        coords: `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`
      });

      const response = await axios.post(`${API}/rastreamento/equipe/localizacao`, {
        dispositivo_id: deviceId,
        latitude: coords.latitude,
        longitude: coords.longitude,
        precisao: coords.precisao,
        altitude: coords.altitude,
        velocidade: coords.velocidade,
        direcao: coords.direcao
      }, {
        withCredentials: false
      });

      setUltimoEnvio(Date.now());
      console.log('✅ Localização enviada com sucesso!');

      // Enviar via WebSocket também
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          tipo: 'localizacao',
          latitude: coords.latitude,
          longitude: coords.longitude,
          timestamp: new Date().toISOString()
        }));
        console.log('✅ Localização enviada via WebSocket');
      }
    } catch (error) {
      console.error('❌ Erro ao enviar localização:', error);
      console.error('Detalhes:', error.response?.data);
    }
  };

  const conectarWebSocket = (equipeId) => {
    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const ws = new WebSocket(`${wsUrl}/api/rastreamento/ws/equipe/${equipeId}`);

    ws.onopen = () => {
      console.log('WebSocket conectado');
      setConectado(true);
    };

    ws.onerror = (error) => {
      console.error('Erro no WebSocket:', error);
      setConectado(false);
    };

    ws.onclose = () => {
      console.log('WebSocket desconectado');
      setConectado(false);
      
      // Tentar reconectar após 5 segundos
      setTimeout(() => {
        if (equipeId) {
          conectarWebSocket(equipeId);
        }
      }, 5000);
    };

    wsRef.current = ws;

    // Ping a cada 30 segundos
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ tipo: 'ping' }));
      }
    }, 30000);

    ws.addEventListener('close', () => clearInterval(pingInterval));
  };

  const atualizarBateria = async () => {
    try {
      if ('getBattery' in navigator) {
        const battery = await navigator.getBattery();
        const nivel = Math.round(battery.level * 100);
        setBateria(nivel);
        
        const deviceId = dispositivoIdRef.current; // Usar REF
        if (deviceId && conectado) {
          await axios.put(`${API}/rastreamento/equipe/dispositivo/${deviceId}/status`, null, {
            params: {
              status: 'ativo',
              bateria: nivel
            },
            withCredentials: false
          });
        }
      }
    } catch (error) {
      console.error('Erro ao obter bateria:', error);
    }
  };

  const updateStatus = async (osId, newStatus) => {
    try {
      await axios.patch(`${API}/os/${osId}/status`, { status: newStatus });
      toast.success('Status atualizado!');
      fetchOrdens();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const handleOpenChecklist = (os) => {
    setSelectedOS(os);
    setChecklistOpen(true);
  };

  const handleSaveChecklist = async () => {
    try {
      await axios.post(`${API}/os/${selectedOS.id}/checklist`, checklist);
      await updateStatus(selectedOS.id, 'concluida');
      
      toast.success('OS concluída com sucesso!');
      setChecklistOpen(false);
      setSelectedOS(null);
      
      // Reset checklist
      setChecklist({
        items: [
          { item: 'Verificação de vazamentos', status: 'na' },
          { item: 'Pressão do sistema', status: 'na' },
          { item: 'Estado das conexões', status: 'na' },
          { item: 'Teste de segurança', status: 'na' },
        ],
        observacoes: ''
      });
      
      fetchOrdens();
    } catch (error) {
      console.error('Error saving checklist:', error);
      toast.error('Erro ao salvar checklist');
    }
  };

  const updateChecklistItem = (index, status) => {
    const newItems = [...checklist.items];
    newItems[index].status = status;
    setChecklist({ ...checklist, items: newItems });
  };

  const openMaps = (endereco, lat, lng) => {
    if (lat && lng) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
    } else {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`, '_blank');
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      pendente: 'Pendente',
      em_deslocamento: 'Em Deslocamento',
      em_execucao: 'Em Execução',
      pausada: 'Pausada'
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Indicador de Rastreamento GPS */}
      {rastreamentoAtivo && (
        <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <MapPin className="w-5 h-5 text-green-600" />
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-green-900">Rastreamento Ativo</p>
                  <p className="text-xs text-green-700">
                    {localizacao ? `Precisão: ${precisao?.toFixed(0)}m` : 'Aguardando GPS...'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                {conectado ? (
                  <div className="flex items-center gap-1 text-green-700">
                    <Wifi className="w-4 h-4" />
                    <span>Online</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-slate-500">
                    <WifiOff className="w-4 h-4" />
                    <span>Offline</span>
                  </div>
                )}
                {bateria !== null && (
                  <div className="flex items-center gap-1 text-green-700">
                    <Battery className="w-4 h-4" />
                    <span>{bateria}%</span>
                  </div>
                )}
              </div>
            </div>
            {ultimoEnvio && (
              <p className="text-xs text-green-600 mt-2">
                Última atualização: {new Date(ultimoEnvio).toLocaleTimeString('pt-BR')}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <div>
        <h1 className="text-3xl font-bold text-slate-900" data-testid="tecnico-app-title">Minhas Ordens de Serviço</h1>
        <p className="text-slate-600 mt-1">Gerencie suas OS em campo</p>
      </div>

      {ordens.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-slate-500">Nenhuma ordem de serviço pendente</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {ordens.map((os) => (
            <Card key={os.id} className="shadow-md" data-testid={`tecnico-os-card-${os.id}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{os.cliente_nome}</CardTitle>
                  <Badge className="capitalize">{getStatusLabel(os.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-slate-600">Tipo: <span className="font-medium text-slate-900">{os.tipo_servico}</span></p>
                  <p className="text-sm text-slate-700 mt-2">{os.descricao}</p>
                </div>

                <div className="flex items-start space-x-2 text-sm">
                  <MapPin className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <p className="text-slate-600">{os.endereco}</p>
                </div>

                {os.materiais_previstos && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-xs font-medium text-blue-900 mb-1">Materiais Necessários:</p>
                    <p className="text-sm text-blue-800">{os.materiais_previstos}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openMaps(os.endereco, os.latitude, os.longitude)}
                    data-testid={`route-button-${os.id}`}
                  >
                    <Navigation className="mr-2 h-4 w-4" />
                    Ver Rota
                  </Button>

                  {os.status === 'pendente' && (
                    <Button
                      size="sm"
                      onClick={() => updateStatus(os.id, 'em_deslocamento')}
                      data-testid={`start-travel-${os.id}`}
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Iniciar Deslocamento
                    </Button>
                  )}

                  {os.status === 'em_deslocamento' && (
                    <Button
                      size="sm"
                      onClick={() => updateStatus(os.id, 'em_execucao')}
                      className="bg-purple-600 hover:bg-purple-700"
                      data-testid={`start-execution-${os.id}`}
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Iniciar Execução
                    </Button>
                  )}

                  {os.status === 'em_execucao' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatus(os.id, 'pausada')}
                      >
                        <Pause className="mr-2 h-4 w-4" />
                        Pausar
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleOpenChecklist(os)}
                        className="bg-green-600 hover:bg-green-700"
                        data-testid={`complete-button-${os.id}`}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Concluir
                      </Button>
                    </>
                  )}

                  {os.status === 'pausada' && (
                    <Button
                      size="sm"
                      onClick={() => updateStatus(os.id, 'em_execucao')}
                    >
                      <Play className="mr-2 h-4 w-4" />
                      Retomar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Checklist Dialog */}
      <Dialog open={checklistOpen} onOpenChange={setChecklistOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Checklist de Conclusão</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 max-h-[60vh] overflow-y-auto">
            <div className="space-y-4">
              {checklist.items.map((item, index) => (
                <div key={index} className="border border-slate-200 rounded-lg p-4">
                  <Label className="text-sm font-medium text-slate-900 mb-3 block">
                    {item.item}
                  </Label>
                  <RadioGroup
                    value={item.status}
                    onValueChange={(value) => updateChecklistItem(index, value)}
                    className="flex space-x-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="ok" id={`${index}-ok`} />
                      <Label htmlFor={`${index}-ok`} className="text-sm cursor-pointer">OK</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="nao_ok" id={`${index}-nao-ok`} />
                      <Label htmlFor={`${index}-nao-ok`} className="text-sm cursor-pointer">Não OK</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="na" id={`${index}-na`} />
                      <Label htmlFor={`${index}-na`} className="text-sm cursor-pointer">N/A</Label>
                    </div>
                  </RadioGroup>
                </div>
              ))}
            </div>

            <div>
              <Label htmlFor="observacoes">Observações</Label>
              <Textarea
                id="observacoes"
                value={checklist.observacoes}
                onChange={(e) => setChecklist({ ...checklist, observacoes: e.target.value })}
                placeholder="Adicione observações sobre o serviço..."
                rows={4}
                className="mt-2"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setChecklistOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveChecklist} className="bg-green-600 hover:bg-green-700">
                Finalizar OS
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TecnicoApp;
