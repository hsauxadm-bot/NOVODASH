import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MapPin, MessageSquare, Settings, Users, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Configuração do Google Maps
const loadGoogleMapsScript = (apiKey) => {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Erro ao carregar Google Maps'));
    document.head.appendChild(script);
  });
};

function Rastreamento({ user }) {
  const navigate = useNavigate();
  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  const markersRef = useRef({});
  const wsRef = useRef(null);

  const [equipes, setEquipes] = useState([]);
  const [statusEquipes, setStatusEquipes] = useState([]);
  const [equipeSelecionada, setEquipeSelecionada] = useState(null);
  const [mensagens, setMensagens] = useState([]);
  const [novaMensagem, setNovaMensagem] = useState('');
  const [googleMapsKey, setGoogleMapsKey] = useState(null);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);

  // Carregar configuração do Google Maps
  useEffect(() => {
    carregarConfigGoogleMaps();
    carregarEquipes();
  }, []);

  // Conectar WebSocket
  useEffect(() => {
    if (user && googleMapsKey) {
      conectarWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user, googleMapsKey]);

  // Inicializar mapa quando API key estiver disponível
  useEffect(() => {
    if (googleMapsKey && mapRef.current && !googleMapRef.current) {
      inicializarMapa();
    }
  }, [googleMapsKey]);

  // Atualizar status das equipes periodicamente
  useEffect(() => {
    if (googleMapsKey) {
      carregarStatusEquipes();
      const interval = setInterval(carregarStatusEquipes, 30000); // A cada 30s
      return () => clearInterval(interval);
    }
  }, [googleMapsKey]);

  const carregarConfigGoogleMaps = async () => {
    try {
      const response = await axios.get(`${API}/configuracoes/mapas/api-key`);
      setGoogleMapsKey(response.data.api_key);
      await loadGoogleMapsScript(response.data.api_key);
      setLoading(false);
    } catch (error) {
      console.error('Erro ao carregar config do Google Maps:', error);
      if (error.response?.status === 404) {
        setLoading(false);
        // Chave não configurada, mostrar tela de configuração
      } else {
        toast.error('Erro ao carregar configuração de mapas');
      }
    }
  };

  const salvarConfigGoogleMaps = async () => {
    if (!apiKeyInput.trim()) {
      toast.error('Por favor, insira uma API Key válida');
      return;
    }

    try {
      await axios.post(`${API}/configuracoes/mapas`, {
        google_maps_api_key: apiKeyInput
      });
      
      toast.success('API Key configurada com sucesso!');
      setConfigDialogOpen(false);
      
      // Recarregar a página para aplicar a nova configuração
      window.location.reload();
    } catch (error) {
      console.error('Erro ao salvar config:', error);
      toast.error('Erro ao salvar configuração');
    }
  };

  const inicializarMapa = async () => {
    if (!window.google || !window.google.maps) {
      console.error('Google Maps não carregado');
      return;
    }

    // Centro inicial (Brasil)
    const center = { lat: -15.7801, lng: -47.9292 };

    googleMapRef.current = new window.google.maps.Map(mapRef.current, {
      zoom: 5,
      center: center,
      mapTypeControl: true,
      streetViewControl: false,
    });
  };

  const carregarEquipes = async () => {
    try {
      const response = await axios.get(`${API}/equipes`);
      setEquipes(response.data);
    } catch (error) {
      console.error('Erro ao carregar equipes:', error);
      toast.error('Erro ao carregar equipes');
    }
  };

  const carregarStatusEquipes = async () => {
    try {
      const response = await axios.get(`${API}/rastreamento/status/equipes`);
      setStatusEquipes(response.data);
      
      // Atualizar marcadores no mapa
      response.data.forEach(status => {
        if (status.ultima_localizacao) {
          atualizarMarcadorEquipe(status);
        }
      });
    } catch (error) {
      console.error('Erro ao carregar status das equipes:', error);
    }
  };

  const atualizarMarcadorEquipe = (status) => {
    if (!googleMapRef.current) return;

    const { equipe_id, equipe_nome, ultima_localizacao, online } = status;
    const { latitude, longitude } = ultima_localizacao;

    // Se já existe marcador, atualizar posição
    if (markersRef.current[equipe_id]) {
      markersRef.current[equipe_id].setPosition({ lat: latitude, lng: longitude });
    } else {
      // Criar novo marcador
      const marker = new window.google.maps.Marker({
        position: { lat: latitude, lng: longitude },
        map: googleMapRef.current,
        title: equipe_nome,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: online ? '#22c55e' : '#94a3b8',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
        },
      });

      // InfoWindow ao clicar
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="padding: 8px;">
            <h3 style="margin: 0; font-weight: bold;">${equipe_nome}</h3>
            <p style="margin: 4px 0; color: ${online ? '#22c55e' : '#94a3b8'}">
              ${online ? 'Online' : 'Offline'}
            </p>
            <p style="margin: 4px 0; font-size: 12px; color: #666;">
              ${new Date(ultima_localizacao.timestamp).toLocaleString('pt-BR')}
            </p>
          </div>
        `,
      });

      marker.addListener('click', () => {
        infoWindow.open(googleMapRef.current, marker);
      });

      markersRef.current[equipe_id] = marker;
    }
  };

  const conectarWebSocket = () => {
    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const ws = new WebSocket(`${wsUrl}/api/rastreamento/ws/central/${user.id}`);

    ws.onopen = () => {
      console.log('WebSocket conectado');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.tipo === 'localizacao') {
        // Atualizar localização em tempo real
        carregarStatusEquipes();
      } else if (data.tipo === 'mensagem') {
        // Nova mensagem recebida
        if (equipeSelecionada && data.mensagem.remetente_id === equipeSelecionada.id) {
          setMensagens(prev => [...prev, data.mensagem]);
        }
        toast.success(`Nova mensagem de ${data.mensagem.remetente_id}`);
      }
    };

    ws.onerror = (error) => {
      console.error('Erro no WebSocket:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket desconectado');
      // Tentar reconectar após 5 segundos
      setTimeout(() => {
        if (user && googleMapsKey) {
          conectarWebSocket();
        }
      }, 5000);
    };

    wsRef.current = ws;
  };

  const abrirChat = async (equipe) => {
    setEquipeSelecionada(equipe);
    setChatOpen(true);
    
    // Carregar mensagens da conversa
    try {
      const response = await axios.get(`${API}/rastreamento/mensagens/conversa`, {
        params: { equipe_id: equipe.equipe_id }
      });
      setMensagens(response.data);
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
      toast.error('Erro ao carregar mensagens');
    }
  };

  const enviarMensagem = async () => {
    if (!novaMensagem.trim() || !equipeSelecionada) return;

    try {
      const mensagemData = {
        remetente_id: user.id,
        remetente_tipo: 'central',
        destinatario_id: equipeSelecionada.equipe_id,
        destinatario_tipo: 'equipe',
        tipo: 'texto',
        conteudo: novaMensagem
      };

      const response = await axios.post(`${API}/rastreamento/mensagens`, mensagemData);
      setMensagens(prev => [...prev, response.data]);
      setNovaMensagem('');
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    }
  };

  const centralizarEquipe = (status) => {
    if (googleMapRef.current && status.ultima_localizacao) {
      const { latitude, longitude } = status.ultima_localizacao;
      googleMapRef.current.setCenter({ lat: latitude, lng: longitude });
      googleMapRef.current.setZoom(15);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Tela de configuração se não houver API Key
  if (!googleMapsKey) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center mb-6">
                <MapPin className="w-16 h-16 mx-auto text-blue-600 mb-4" />
                <h1 className="text-2xl font-bold mb-2">Configurar Google Maps</h1>
                <p className="text-slate-600">
                  Para utilizar o módulo de Rastreamento em Tempo Real, você precisa configurar uma API Key do Google Maps.
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-900 mb-2">📋 Como obter sua API Key do Google Maps:</h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
                  <li>Acesse o <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" className="underline font-medium">Google Cloud Console</a></li>
                  <li>Crie um novo projeto ou selecione um projeto existente</li>
                  <li>No menu lateral, vá em <strong>APIs e Serviços → Credenciais</strong></li>
                  <li>Clique em <strong>Criar Credenciais → Chave de API</strong></li>
                  <li>Copie a chave gerada</li>
                  <li>Habilite as APIs necessárias:
                    <ul className="list-disc list-inside ml-4 mt-1">
                      <li><strong>Maps JavaScript API</strong></li>
                      <li><strong>Places API</strong> (opcional, para busca de locais)</li>
                    </ul>
                  </li>
                  <li>Cole a chave no campo abaixo</li>
                </ol>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="api-key">API Key do Google Maps</Label>
                  <Input
                    id="api-key"
                    type="text"
                    placeholder="Cole sua API Key aqui (ex: AIzaSyA...)"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    className="font-mono text-sm"
                  />
                </div>

                <Button onClick={salvarConfigGoogleMaps} className="w-full">
                  <Settings className="w-4 h-4 mr-2" />
                  Salvar Configuração
                </Button>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>⚠️ Importante:</strong> Após salvar, a página será recarregada e o mapa será carregado automaticamente.
                  Certifique-se de que sua API Key está ativa e as APIs necessárias estão habilitadas.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-slate-50">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MapPin className="w-6 h-6 text-blue-600" />
          Rastreamento em Tempo Real
        </h1>
        <p className="text-slate-600 text-sm mt-1">Acompanhe a localização das equipes de campo e comunique-se em tempo real</p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Mapa */}
        <div className="flex-1 relative">
          <div ref={mapRef} className="w-full h-full" />
        </div>

        {/* Painel lateral - Lista de equipes */}
        <div className="w-80 bg-white border-l flex flex-col">
          <div className="p-4 border-b">
            <h2 className="font-semibold flex items-center gap-2">
              <Users className="w-5 h-5" />
              Equipes ({statusEquipes.length})
            </h2>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-3">
              {statusEquipes.map((status) => (
                <Card key={status.equipe_id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Circle 
                          className={`w-3 h-3 fill-current ${status.online ? 'text-green-500' : 'text-slate-400'}`}
                        />
                        <h3 className="font-medium text-sm">{status.equipe_nome}</h3>
                      </div>
                      <Badge variant={status.online ? "default" : "secondary"} className="text-xs">
                        {status.online ? 'Online' : 'Offline'}
                      </Badge>
                    </div>

                    {status.ultima_localizacao && (
                      <p className="text-xs text-slate-500 mb-2">
                        Última atualização: {new Date(status.ultima_localizacao.timestamp).toLocaleTimeString('pt-BR')}
                      </p>
                    )}

                    {status.bateria && (
                      <p className="text-xs text-slate-500 mb-3">
                        🔋 Bateria: {status.bateria}%
                      </p>
                    )}

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => centralizarEquipe(status)}
                        disabled={!status.ultima_localizacao}
                      >
                        <MapPin className="w-3 h-3 mr-1" />
                        Localizar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => abrirChat(status)}
                      >
                        <MessageSquare className="w-3 h-3 mr-1" />
                        Chat
                        {status.mensagens_nao_lidas > 0 && (
                          <Badge variant="destructive" className="ml-1 text-xs">
                            {status.mensagens_nao_lidas}
                          </Badge>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {statusEquipes.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhuma equipe encontrada</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Dialog de Chat */}
      <Dialog open={chatOpen} onOpenChange={setChatOpen}>
        <DialogContent className="max-w-lg h-[600px] flex flex-col p-0">
          <DialogHeader className="p-6 pb-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              {equipeSelecionada?.equipe_nome}
            </DialogTitle>
            <DialogDescription>
              Conversa em tempo real com a equipe
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 p-6">
            <div className="space-y-3">
              {mensagens.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.remetente_tipo === 'central' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-2 ${
                      msg.remetente_tipo === 'central'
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
            </div>
          </ScrollArea>

          <div className="p-4 border-t">
            <div className="flex gap-2">
              <Textarea
                placeholder="Digite sua mensagem..."
                value={novaMensagem}
                onChange={(e) => setNovaMensagem(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    enviarMensagem();
                  }
                }}
                rows={2}
                className="flex-1 resize-none"
              />
              <Button onClick={enviarMensagem} disabled={!novaMensagem.trim()}>
                Enviar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Rastreamento;
