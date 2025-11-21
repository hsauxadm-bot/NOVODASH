import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, MapPin, Calendar, User, FileText, Package } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const statusColors = {
  pendente: 'bg-yellow-100 text-yellow-800',
  em_deslocamento: 'bg-blue-100 text-blue-800',
  em_execucao: 'bg-purple-100 text-purple-800',
  pausada: 'bg-red-100 text-red-800',
  concluida: 'bg-green-100 text-green-800',
  faturada: 'bg-emerald-100 text-emerald-800'
};

const OrdemServicoDetalhes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [os, setOs] = useState(null);
  const [checklist, setChecklist] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOSDetails();
  }, [id]);

  const fetchOSDetails = async () => {
    try {
      const [osRes, checklistRes] = await Promise.all([
        axios.get(`${API}/os/${id}`),
        axios.get(`${API}/os/${id}/checklist`).catch(() => ({ data: null }))
      ]);
      
      setOs(osRes.data);
      setChecklist(checklistRes.data);
    } catch (error) {
      console.error('Error fetching OS:', error);
      toast.error('Erro ao carregar detalhes da OS');
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      pendente: 'Pendente',
      em_deslocamento: 'Em Deslocamento',
      em_execucao: 'Em Execução',
      pausada: 'Pausada',
      concluida: 'Concluída',
      faturada: 'Faturada'
    };
    return labels[status] || status;
  };

  const getTipoServicoLabel = (tipo) => {
    const labels = {
      instalacao: 'Instalação',
      manutencao: 'Manutenção',
      vistoria: 'Vistoria',
      emergencial: 'Emergencial'
    };
    return labels[tipo] || tipo;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!os) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">OS não encontrada</p>
        <Button onClick={() => navigate('/os')} className="mt-4">
          Voltar
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="outline" onClick={() => navigate('/os')} data-testid="back-button">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="os-details-title">Detalhes da OS</h1>
          <p className="text-slate-600 mt-1">#{os.id.substring(0, 8)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Informações Gerais</CardTitle>
                <Badge className={statusColors[os.status]}>
                  {getStatusLabel(os.status)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-600">Cliente</label>
                <p className="text-lg text-slate-900 mt-1">{os.cliente_nome}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600">Tipo de Serviço</label>
                <p className="text-slate-900 mt-1">{getTipoServicoLabel(os.tipo_servico)}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600">Descrição</label>
                <p className="text-slate-900 mt-1">{os.descricao}</p>
              </div>

              <div className="flex items-start space-x-2">
                <MapPin className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <label className="text-sm font-medium text-slate-600">Endereço</label>
                  <p className="text-slate-900 mt-1">{os.endereco}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Prioridade</label>
                  <p className="text-slate-900 mt-1 capitalize">{os.prioridade}</p>
                </div>

                {os.tecnico_nome && (
                  <div>
                    <label className="text-sm font-medium text-slate-600">Técnico</label>
                    <p className="text-slate-900 mt-1">{os.tecnico_nome}</p>
                  </div>
                )}
              </div>

              {os.materiais_previstos && (
                <div className="flex items-start space-x-2">
                  <Package className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <label className="text-sm font-medium text-slate-600">Materiais Previstos</label>
                    <p className="text-slate-900 mt-1">{os.materiais_previstos}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Checklist */}
          {checklist && (
            <Card>
              <CardHeader>
                <CardTitle>Checklist de Serviço</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {checklist.items && checklist.items.length > 0 && (
                  <div className="space-y-2">
                    {checklist.items.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <span className="text-slate-900">{item.item}</span>
                        <Badge className={
                          item.status === 'ok' ? 'bg-green-100 text-green-800' :
                          item.status === 'nao_ok' ? 'bg-red-100 text-red-800' :
                          'bg-slate-100 text-slate-800'
                        }>
                          {item.status === 'ok' ? 'OK' : item.status === 'nao_ok' ? 'Não OK' : 'N/A'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}

                {checklist.observacoes && (
                  <div>
                    <label className="text-sm font-medium text-slate-600">Observações</label>
                    <p className="text-slate-900 mt-1 p-3 bg-slate-50 rounded-lg">{checklist.observacoes}</p>
                  </div>
                )}

                {checklist.fotos_urls && checklist.fotos_urls.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-slate-600 mb-2 block">Fotos</label>
                    <div className="grid grid-cols-3 gap-2">
                      {checklist.fotos_urls.map((url, index) => (
                        <img key={index} src={url} alt={`Foto ${index + 1}`} className="w-full h-32 object-cover rounded-lg" />
                      ))}
                    </div>
                  </div>
                )}

                {checklist.assinatura_cliente && (
                  <div>
                    <label className="text-sm font-medium text-slate-600 mb-2 block">Assinatura do Cliente</label>
                    <div className="border-2 border-slate-200 rounded-lg p-2 bg-white">
                      <img src={checklist.assinatura_cliente} alt="Assinatura" className="max-h-32" />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Timeline */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 mt-2 rounded-full bg-blue-500" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">Criada</p>
                    <p className="text-xs text-slate-500">
                      {new Date(os.created_at).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>

                {os.data_agendamento && (
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 mt-2 rounded-full bg-yellow-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">Agendada</p>
                      <p className="text-xs text-slate-500">
                        {new Date(os.data_agendamento).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>
                )}

                {os.data_inicio && (
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 mt-2 rounded-full bg-purple-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">Iniciada</p>
                      <p className="text-xs text-slate-500">
                        {new Date(os.data_inicio).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>
                )}

                {os.data_conclusao && (
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 mt-2 rounded-full bg-green-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">Concluída</p>
                      <p className="text-xs text-slate-500">
                        {new Date(os.data_conclusao).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default OrdemServicoDetalhes;
