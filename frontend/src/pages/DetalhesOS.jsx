import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  FileText,
  User,
  Users,
  Clock,
  Calendar,
  Play,
  CheckCircle,
  Upload,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const STATUS_CONFIG = {
  'Pendente': { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  'Em Atendimento': { color: 'bg-blue-100 text-blue-800', icon: Play },
  'Finalizada': { color: 'bg-green-100 text-green-800', icon: CheckCircle },
};

function DetalhesOS({ user }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [os, setOS] = useState(null);
  const [iniciarDialogOpen, setIniciarDialogOpen] = useState(false);
  const [finalizarDialogOpen, setFinalizarDialogOpen] = useState(false);
  const [observacoesInicio, setObservacoesInicio] = useState('');
  const [observacoesFinalizacao, setObservacoesFinalizacao] = useState('');
  const [foto, setFoto] = useState(null);
  const [fotoPreview, setFotoPreview] = useState(null);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    carregarOS();
  }, [id]);

  const carregarOS = async () => {
    try {
      const response = await axios.get(`${API}/os/${id}`);
      setOS(response.data);
    } catch (error) {
      console.error('Erro ao carregar OS:', error);
      toast.error('Erro ao carregar OS');
      navigate('/os');
    } finally {
      setLoading(false);
    }
  };

  const handleIniciarAtendimento = async () => {
    try {
      await axios.post(`${API}/os/${id}/iniciar`, {
        observacoes_inicio: observacoesInicio
      });
      toast.success('Atendimento iniciado com sucesso!');
      setIniciarDialogOpen(false);
      carregarOS();
    } catch (error) {
      console.error('Erro ao iniciar atendimento:', error);
      toast.error(error.response?.data?.detail || 'Erro ao iniciar atendimento');
    }
  };

  const handleUploadFoto = async (file) => {
    if (!file) return;

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    // Validar tamanho (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Imagem muito grande. Máximo 5MB');
      return;
    }

    setUploadingFoto(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/os/upload-foto`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setFoto(response.data.foto_url);
      setFotoPreview(URL.createObjectURL(file));
      toast.success('Foto enviada com sucesso!');
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao enviar foto');
    } finally {
      setUploadingFoto(false);
    }
  };

  const handleFinalizarOS = async () => {
    if (!foto) {
      toast.error('É obrigatório enviar uma foto de comprovação');
      return;
    }

    try {
      await axios.post(`${API}/os/${id}/finalizar`, {
        foto_comprovacao: foto,
        observacoes_finalizacao: observacoesFinalizacao,
        materiais_utilizados: []
      });
      toast.success('OS finalizada com sucesso!');
      setFinalizarDialogOpen(false);
      carregarOS();
    } catch (error) {
      console.error('Erro ao finalizar OS:', error);
      toast.error(error.response?.data?.detail || 'Erro ao finalizar OS');
    }
  };

  const formatarData = (dataISO) => {
    const data = new Date(dataISO);
    return data.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG['Pendente'];
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} text-lg px-4 py-1`}>
        <Icon className="w-4 h-4 mr-2" />
        {status}
      </Badge>
    );
  };

  const podeIniciar = () => {
    return os?.status === 'Pendente';
  };

  const podeFinalizar = () => {
    return os?.status === 'Em Atendimento';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!os) {
    return null;
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(user.role === 'tecnico' ? '/tecnico' : '/os')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-slate-900">{os.numero_os}</h1>
            {getStatusBadge(os.status)}
          </div>
          <p className="text-slate-600 mt-1">{os.tipo_servico}</p>
        </div>
      </div>

      {/* Botões de Ação */}
      {(podeIniciar() || podeFinalizar()) && (
        <div className="flex gap-4">
          {podeIniciar() && (
            <Button
              onClick={() => setIniciarDialogOpen(true)}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Play className="w-4 h-4 mr-2" />
              Iniciar Atendimento
            </Button>
          )}
          {podeFinalizar() && (
            <Button
              onClick={() => setFinalizarDialogOpen(true)}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Finalizar OS
            </Button>
          )}
        </div>
      )}

      {/* Dados da OS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cliente */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="w-5 h-5" />
              Cliente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">{os.cliente_nome}</p>
          </CardContent>
        </Card>

        {/* Equipe */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="w-5 h-5" />
              Equipe Responsável
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">{os.equipe_nome}</p>
          </CardContent>
        </Card>

        {/* Prazo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="w-5 h-5" />
              Prazo Final
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">{formatarData(os.prazo_final)}</p>
          </CardContent>
        </Card>

        {/* Data de Criação */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calendar className="w-5 h-5" />
              Criada em
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">{formatarData(os.created_at)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Descrição */}
      {os.descricao && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Descrição do Serviço
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-700 whitespace-pre-wrap">{os.descricao}</p>
          </CardContent>
        </Card>
      )}

      {/* Observações */}
      {os.observacoes && (
        <Card>
          <CardHeader>
            <CardTitle>Observações Internas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-700 whitespace-pre-wrap">{os.observacoes}</p>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      {(os.iniciado_em || os.finalizado_em) && (
        <Card>
          <CardHeader>
            <CardTitle>Histórico</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {os.iniciado_em && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <Play className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold">Atendimento Iniciado</p>
                    <p className="text-sm text-slate-600">{formatarData(os.iniciado_em)}</p>
                    {os.observacoes_inicio && (
                      <p className="text-sm text-slate-700 mt-2">{os.observacoes_inicio}</p>
                    )}
                  </div>
                </div>
              )}
              {os.finalizado_em && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">OS Finalizada</p>
                    <p className="text-sm text-slate-600">{formatarData(os.finalizado_em)}</p>
                    {os.observacoes_finalizacao && (
                      <p className="text-sm text-slate-700 mt-2">{os.observacoes_finalizacao}</p>
                    )}
                    {os.foto_comprovacao && (
                      <div className="mt-4">
                        <p className="text-sm font-semibold mb-2">Foto de Comprovação:</p>
                        <img
                          src={os.foto_comprovacao}
                          alt="Comprovação"
                          className="max-w-md rounded-lg border"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog Iniciar Atendimento */}
      <Dialog open={iniciarDialogOpen} onOpenChange={setIniciarDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Iniciar Atendimento</DialogTitle>
            <DialogDescription>
              Confirme o início do atendimento desta OS
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Observações do Início (opcional)</Label>
              <Textarea
                value={observacoesInicio}
                onChange={(e) => setObservacoesInicio(e.target.value)}
                rows={3}
                placeholder="Ex: Chegamos no local, cliente presente..."
                className="mt-2"
              />
            </div>
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => setIniciarDialogOpen(false)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleIniciarAtendimento}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                Iniciar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Finalizar OS */}
      <Dialog open={finalizarDialogOpen} onOpenChange={setFinalizarDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Finalizar OS</DialogTitle>
            <DialogDescription>
              Envie uma foto de comprovação e finalize a OS
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {/* Upload de Foto */}
            <div>
              <Label className="text-base font-semibold">Foto de Comprovação *</Label>
              <p className="text-sm text-slate-600 mb-3">Obrigatório enviar uma foto do serviço executado</p>
              
              {!fotoPreview ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
                >
                  <Upload className="w-12 h-12 mx-auto text-slate-400 mb-4" />
                  <p className="text-sm text-slate-600">Clique para selecionar uma foto</p>
                  <p className="text-xs text-slate-500 mt-1">PNG, JPG ou JPEG (máx. 5MB)</p>
                </div>
              ) : (
                <div className="relative">
                  <img
                    src={fotoPreview}
                    alt="Preview"
                    className="max-w-full rounded-lg border"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => {
                      setFoto(null);
                      setFotoPreview(null);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadFoto(e.target.files[0])}
                className="hidden"
              />
            </div>

            {/* Observações */}
            <div>
              <Label>Observações da Finalização (opcional)</Label>
              <Textarea
                value={observacoesFinalizacao}
                onChange={(e) => setObservacoesFinalizacao(e.target.value)}
                rows={3}
                placeholder="Ex: Serviço concluído conforme solicitado..."
                className="mt-2"
              />
            </div>

            {/* Botões */}
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => {
                  setFinalizarDialogOpen(false);
                  setFoto(null);
                  setFotoPreview(null);
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleFinalizarOS}
                disabled={!foto || uploadingFoto}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {uploadingFoto ? 'Enviando...' : 'Finalizar OS'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DetalhesOS;