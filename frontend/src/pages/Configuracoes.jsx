import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Settings, MapPin, Save, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Configuracoes({ user }) {
  const [googleMapsKey, setGoogleMapsKey] = useState('');
  const [googleMapsKeyConfigurada, setGoogleMapsKeyConfigurada] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    carregarConfiguracoes();
  }, []);

  const carregarConfiguracoes = async () => {
    try {
      const response = await axios.get(`${API}/configuracoes/mapas`);
      setGoogleMapsKeyConfigurada(response.data.google_maps_api_key_configurada);
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    } finally {
      setLoading(false);
    }
  };

  const salvarConfigGoogleMaps = async () => {
    if (!googleMapsKey.trim()) {
      toast.error('Por favor, insira uma API Key válida');
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/configuracoes/mapas`, {
        google_maps_api_key: googleMapsKey
      });
      
      toast.success('Configuração salva com sucesso!');
      setGoogleMapsKeyConfigurada(true);
      setGoogleMapsKey(''); // Limpar o campo por segurança
      
      // Recarregar configurações
      await carregarConfiguracoes();
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Settings className="w-8 h-8 text-blue-600" />
            Configurações do Sistema
          </h1>
          <p className="text-slate-600 mt-2">Gerencie as configurações e integrações do sistema</p>
        </div>

        <Tabs defaultValue="mapas" className="w-full">
          <TabsList className="grid w-full grid-cols-1 mb-6">
            <TabsTrigger value="mapas" className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Google Maps
            </TabsTrigger>
          </TabsList>

          <TabsContent value="mapas">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  Configuração do Google Maps
                </CardTitle>
                <CardDescription>
                  Configure a API Key do Google Maps para habilitar o módulo de Rastreamento em Tempo Real
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Status da configuração */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <Key className="w-5 h-5 text-slate-600" />
                    <div>
                      <p className="font-medium text-slate-900">Status da API Key</p>
                      <p className="text-sm text-slate-600">
                        {googleMapsKeyConfigurada 
                          ? 'API Key configurada e ativa' 
                          : 'API Key não configurada'}
                      </p>
                    </div>
                  </div>
                  <div>
                    {googleMapsKeyConfigurada ? (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                        ✓ Configurada
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                        ⚠ Não configurada
                      </span>
                    )}
                  </div>
                </div>

                {/* Instruções */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
                  <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                    📋 Como obter sua API Key do Google Maps:
                  </h3>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-blue-900">
                    <li>
                      Acesse o{' '}
                      <a 
                        href="https://console.cloud.google.com/" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="underline font-semibold hover:text-blue-700"
                      >
                        Google Cloud Console
                      </a>
                    </li>
                    <li>Crie um novo projeto ou selecione um projeto existente</li>
                    <li>
                      No menu lateral, vá em <strong>APIs e Serviços → Credenciais</strong>
                    </li>
                    <li>
                      Clique em <strong>Criar Credenciais → Chave de API</strong>
                    </li>
                    <li>Copie a chave gerada</li>
                    <li>
                      <strong>Importante:</strong> Habilite as seguintes APIs no seu projeto:
                      <ul className="list-disc list-inside ml-6 mt-2 space-y-1">
                        <li><strong>Maps JavaScript API</strong> (obrigatória)</li>
                        <li><strong>Places API</strong> (opcional, para busca de locais)</li>
                      </ul>
                    </li>
                    <li>Cole a chave no campo abaixo e clique em "Salvar"</li>
                  </ol>
                </div>

                {/* Formulário de configuração */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="google-maps-key">API Key do Google Maps</Label>
                    <Input
                      id="google-maps-key"
                      type="text"
                      placeholder="Cole sua API Key aqui (ex: AIzaSyA...)"
                      value={googleMapsKey}
                      onChange={(e) => setGoogleMapsKey(e.target.value)}
                      className="font-mono text-sm mt-2"
                    />
                    <p className="text-xs text-slate-500 mt-2">
                      {googleMapsKeyConfigurada 
                        ? 'Você pode atualizar a API Key a qualquer momento inserindo uma nova chave acima.' 
                        : 'Sua API Key será armazenada de forma segura no banco de dados.'}
                    </p>
                  </div>

                  <Button 
                    onClick={salvarConfigGoogleMaps} 
                    disabled={saving || !googleMapsKey.trim()}
                    className="w-full"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {saving ? 'Salvando...' : 'Salvar Configuração'}
                  </Button>
                </div>

                {/* Aviso */}
                {googleMapsKeyConfigurada && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      ✅ <strong>API Key configurada!</strong> O módulo de Rastreamento em Tempo Real está pronto para uso.
                      Acesse pelo menu <strong>Frota e Logística → Rastreamento</strong>.
                    </p>
                  </div>
                )}
                
                {!googleMapsKeyConfigurada && (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      ⚠️ <strong>Atenção:</strong> O módulo de Rastreamento em Tempo Real não funcionará até que você configure
                      uma API Key válida do Google Maps. Siga as instruções acima para obter sua chave.
                    </p>
                  </div>
                )}

                {/* Links úteis */}
                <div className="pt-4 border-t">
                  <h4 className="font-medium text-slate-900 mb-3">Links Úteis:</h4>
                  <div className="space-y-2 text-sm">
                    <a
                      href="https://console.cloud.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      🔗 Google Cloud Console
                    </a>
                    <a
                      href="https://developers.google.com/maps/documentation/javascript/get-api-key"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      📚 Documentação - Como obter uma API Key
                    </a>
                    <a
                      href="https://console.cloud.google.com/apis/library"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      ⚙️ Biblioteca de APIs do Google Cloud
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default Configuracoes;
