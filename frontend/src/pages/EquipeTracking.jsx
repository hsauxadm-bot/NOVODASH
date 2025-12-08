import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MapPin, 
  MessageSquare, 
  Power, 
  Battery, 
  Wifi,
  WifiOff,
  Send,
  Navigation,
  Clock,
  User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function EquipeTracking() {
  const navigate = useNavigate();
  const wsRef = useRef(null);
  const watchIdRef = useRef(null);
  const batteryIntervalRef = useRef(null);

  // Estados de autenticação
  const [loggedIn, setLoggedIn] = useState(false);
  const [equipeData, setEquipeData] = useState(null);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Estados de localização
  const [localizacao, setLocalizacao] = useState(null);
  const [rastreamentoAtivo, setRastreamentoAtivo] = useState(false);
  const [ultimoEnvio, setUltimoEnvio] = useState(null);
  const [precisao, setPrecisao] = useState(null);

  // Estados de conexão
  const [conectado, setConectado] = useState(false);
  const [bateria, setBateria] = useState(null);
  const [dispositivoId, setDispositivoId] = useState(null);

  // Estados de chat
  const [mensagens, setMensagens] = useState([]);
  const [novaMensagem, setNovaMensagem] = useState('');
  const [chatAberto, setChatAberto] = useState(false);

  // Verificar se já está logado
  useEffect(() => {
    const equipeStorage = localStorage.getItem('equipe_tracking');
    if (equipeStorage) {
      try {
        const data = JSON.parse(equipeStorage);
        setEquipeData(data);
        setLoggedIn(true);
        buscarDispositivo(data.id);
      } catch (error) {
        console.error('Erro ao recuperar dados:', error);
        localStorage.removeItem('equipe_tracking');
      }
    }
  }, []);

  // Conectar WebSocket quando logado
  useEffect(() => {
    if (loggedIn && equipeData) {
      conectarWebSocket();
      carregarMensagens();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [loggedIn, equipeData]);

  // Monitorar bateria
  useEffect(() => {
    if (loggedIn) {
      atualizarBateria();
      batteryIntervalRef.current = setInterval(atualizarBateria, 60000); // A cada 1 minuto
      
      return () => {
        if (batteryIntervalRef.current) {
          clearInterval(batteryIntervalRef.current);
        }
      };
    }
  }, [loggedIn]);

  const fazerLogin = async () => {
    if (!email || !senha) {
      toast.error('Preencha email e senha');
      return;
    }

    setLoggingIn(true);
    try {
      // Login de equipe (não requer credenciais de admin)
      const response = await axios.post(`${API}/equipes/login`, {
        email: email,
        senha: senha
      }, {
        withCredentials: false  // Não enviar cookies de admin
      });

      const equipe = response.data;
      setEquipeData(equipe);
      setLoggedIn(true);
      
      // Salvar no localStorage
      localStorage.setItem('equipe_tracking', JSON.stringify(equipe));
      
      toast.success(`Bem-vindo, Equipe ${equipe.id.substring(0, 8)}!`);
      
      // Buscar ou criar dispositivo
      await buscarDispositivo(equipe.id);
    } catch (error) {
      console.error('Erro no login:', error);
      console.error('Resposta:', error.response);
      toast.error(error.response?.data?.detail || 'Erro ao fazer login. Verifique as credenciais.');
    } finally {
      setLoggingIn(false);
    }
  };

  const buscarDispositivo = async (equipeId) => {
    try {
      // Buscar dispositivo da equipe (endpoint público)
      const response = await axios.get(`${API}/rastreamento/equipe/dispositivo/${equipeId}`, {
        withCredentials: false
      });
      setDispositivoId(response.data.id);
    } catch (error) {
      console.error('Erro ao buscar dispositivo:', error);
      // Se não existe, criar
      if (error.response?.status === 404) {
        await criarDispositivo(equipeId);
      }
    }
  };

  const criarDispositivo = async (equipeId) => {
    try {
      // Obter informações do dispositivo
      const userAgent = navigator.userAgent;
      const modelo = /Android/.test(userAgent) ? 'Android' : 
                    /iPhone|iPad/.test(userAgent) ? 'iOS' : 'Web';
      
      const response = await axios.post(`${API}/rastreamento/equipe/dispositivo`, {
        equipe_id: equipeId,
        numero_celular: equipeData?.telefone || 'N/A',
        modelo: modelo,
        sistema_operacional: navigator.platform
      }, {
        withCredentials: false
      });

      setDispositivoId(response.data.id);
      toast.success('Dispositivo registrado!');
    } catch (error) {
      console.error('Erro ao criar dispositivo:', error);
      toast.error('Erro ao registrar dispositivo');
    }
  };

  const conectarWebSocket = () => {
    if (!equipeData) return;

    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const ws = new WebSocket(`${wsUrl}/api/rastreamento/ws/equipe/${equipeData.id}`);

    ws.onopen = () => {
      console.log('WebSocket conectado');
      setConectado(true);
      toast.success('Conectado à central');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.tipo === 'mensagem') {
        // Nova mensagem recebida
        setMensagens(prev => [...prev, data.mensagem]);
        toast.success('Nova mensagem da central');
      } else if (data.tipo === 'pong') {
        // Resposta ao ping
        console.log('Conexão ativa');
      }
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
        if (loggedIn && equipeData) {
          conectarWebSocket();
        }
      }, 5000);
    };

    wsRef.current = ws;

    // Enviar ping a cada 30 segundos para manter conexão ativa
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ tipo: 'ping' }));
      }
    }, 30000);

    // Limpar intervalo quando fechar
    ws.addEventListener('close', () => clearInterval(pingInterval));
  };

  const iniciarRastreamento = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocalização não suportada pelo navegador');
      return;
    }

    if (!dispositivoId) {
      toast.error('Dispositivo não registrado. Faça login novamente.');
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
        
        // Enviar primeira localização
        enviarLocalizacao(coords);
        
        toast.success('Rastreamento iniciado!');
      },
      (error) => {
        console.error('Erro ao obter localização:', error);
        toast.error('Erro ao acessar GPS. Verifique as permissões.');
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
        
        // Enviar localização a cada 30 segundos
        const agora = Date.now();
        if (!ultimoEnvio || (agora - ultimoEnvio > 30000)) {
          enviarLocalizacao(coords);
        }
      },
      (error) => {
        console.error('Erro ao monitorar localização:', error);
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
    toast.success('Rastreamento pausado');
  };

  const enviarLocalizacao = async (coords) => {
    if (!dispositivoId) return;

    try {
      await axios.post(`${API}/rastreamento/equipe/localizacao`, {
        dispositivo_id: dispositivoId,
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
      
      // Também enviar via WebSocket para atualização em tempo real
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          tipo: 'localizacao',
          latitude: coords.latitude,
          longitude: coords.longitude,
          timestamp: new Date().toISOString()
        }));
      }

      console.log('Localização enviada:', coords);
    } catch (error) {
      console.error('Erro ao enviar localização:', error);
    }
  };

  const atualizarBateria = async () => {
    try {
      if ('getBattery' in navigator) {
        const battery = await navigator.getBattery();
        const nivel = Math.round(battery.level * 100);
        setBateria(nivel);
        
        // Atualizar no backend se conectado
        if (dispositivoId && conectado) {
          await axios.put(`${API}/rastreamento/equipe/dispositivo/${dispositivoId}/status`, null, {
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

  const carregarMensagens = async () => {
    if (!equipeData) return;

    try {
      const response = await axios.get(`${API}/rastreamento/equipe/mensagens/${equipeData.id}`, {
        withCredentials: false
      });
      setMensagens(response.data);
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
    }
  };

  const enviarMensagemChat = async () => {
    if (!novaMensagem.trim() || !equipeData) return;

    try {
      const mensagemData = {
        remetente_id: equipeData.id,
        remetente_tipo: 'equipe',
        destinatario_id: 'central',
        destinatario_tipo: 'central',
        tipo: 'texto',
        conteudo: novaMensagem
      };

      const response = await axios.post(`${API}/rastreamento/equipe/mensagem`, mensagemData, {
        withCredentials: false
      });
      setMensagens(prev => [...prev, response.data]);
      setNovaMensagem('');
      
      // Enviar via WebSocket também
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          tipo: 'mensagem',
          ...mensagemData
        }));
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    }
  };

  const fazerLogout = () => {
    pararRastreamento();
    
    if (wsRef.current) {
      wsRef.current.close();
    }
    
    localStorage.removeItem('equipe_tracking');
    setLoggedIn(false);
    setEquipeData(null);
    setDispositivoId(null);
    toast.success('Logout realizado');
  };

  // Tela de Login
  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
              <MapPin className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl">Rastreamento de Equipe</CardTitle>
            <p className="text-slate-600 text-sm mt-2">
              Faça login para iniciar o rastreamento
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Email da Equipe</Label>
              <Input
                id="email"
                type="email"
                placeholder="equipe@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                placeholder="••••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && fazerLogin()}
                className="mt-1"
              />
            </div>
            <Button 
              onClick={fazerLogin} 
              disabled={loggingIn}
              className="w-full"
            >
              {loggingIn ? 'Entrando...' : 'Entrar'}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Tela Principal (Mobile-First)
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-semibold">Equipe</h1>
              <p className="text-xs text-blue-100">
                ID: {equipeData?.id?.substring(0, 8)}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={fazerLogout}
            className="text-white hover:bg-white/20"
          >
            <Power className="w-4 h-4" />
          </Button>
        </div>

        {/* Status Bar */}
        <div className="mt-4 flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            {conectado ? (
              <>
                <Wifi className="w-4 h-4" />
                <span>Conectado</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                <span>Desconectado</span>
              </>
            )}
          </div>
          {bateria !== null && (
            <div className="flex items-center gap-2">
              <Battery className="w-4 h-4" />
              <span>{bateria}%</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Card de Rastreamento */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Navigation className="w-5 h-5 text-blue-600" />
              Rastreamento GPS
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {localizacao ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Latitude:</span>
                  <span className="font-mono">{localizacao.latitude.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Longitude:</span>
                  <span className="font-mono">{localizacao.longitude.toFixed(6)}</span>
                </div>
                {precisao && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Precisão:</span>
                    <span>{precisao.toFixed(0)}m</span>
                  </div>
                )}
                {ultimoEnvio && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                    <Clock className="w-3 h-3" />
                    Último envio: {new Date(ultimoEnvio).toLocaleTimeString('pt-BR')}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-slate-600 text-sm text-center py-4">
                Inicie o rastreamento para compartilhar sua localização
              </p>
            )}

            <Button
              onClick={rastreamentoAtivo ? pararRastreamento : iniciarRastreamento}
              className={`w-full ${rastreamentoAtivo ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
            >
              {rastreamentoAtivo ? (
                <>
                  <Power className="w-4 h-4 mr-2" />
                  Pausar Rastreamento
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 mr-2" />
                  Iniciar Rastreamento
                </>
              )}
            </Button>

            {rastreamentoAtivo && (
              <div className="flex items-center justify-center gap-2 text-xs text-green-600">
                <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                <span>Rastreamento ativo</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card de Chat */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-lg">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                Chat com Central
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setChatAberto(!chatAberto)}
              >
                {chatAberto ? 'Fechar' : 'Abrir'}
              </Button>
            </CardTitle>
          </CardHeader>
          {chatAberto && (
            <CardContent className="space-y-4">
              <ScrollArea className="h-64 border rounded-lg p-3">
                <div className="space-y-3">
                  {mensagens.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.remetente_tipo === 'equipe' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 ${
                          msg.remetente_tipo === 'equipe'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200 text-slate-900'
                        }`}
                      >
                        <p className="text-sm">{msg.conteudo}</p>
                        <p className="text-xs opacity-70 mt-1">
                          {new Date(msg.timestamp).toLocaleTimeString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))}
                  {mensagens.length === 0 && (
                    <p className="text-center text-slate-500 text-sm py-8">
                      Nenhuma mensagem ainda
                    </p>
                  )}
                </div>
              </ScrollArea>

              <div className="flex gap-2">
                <Textarea
                  placeholder="Digite sua mensagem..."
                  value={novaMensagem}
                  onChange={(e) => setNovaMensagem(e.target.value)}
                  rows={2}
                  className="resize-none"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      enviarMensagemChat();
                    }
                  }}
                />
                <Button onClick={enviarMensagemChat} disabled={!novaMensagem.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Instruções */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-blue-900 mb-2">📱 Instruções:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Mantenha o GPS ativado</li>
              <li>• Permita acesso à localização</li>
              <li>• Mantenha a tela ligada durante o rastreamento</li>
              <li>• Sua localização é enviada automaticamente</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default EquipeTracking;
