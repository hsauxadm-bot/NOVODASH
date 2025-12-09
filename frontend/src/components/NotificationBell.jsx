import { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card } from '@/components/ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function NotificationBell() {
  const navigate = useNavigate();
  const [notificacoes, setNotificacoes] = useState([]);
  const [countNaoLidas, setCountNaoLidas] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    carregarCount();
    
    // Atualizar a cada 30 segundos
    const interval = setInterval(carregarCount, 30000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (open) {
      carregarNotificacoes();
    }
  }, [open]);

  const carregarCount = async () => {
    try {
      const response = await axios.get(`${API}/notificacoes/nao-lidas/count`);
      setCountNaoLidas(response.data.count);
    } catch (error) {
      console.error('Erro ao carregar count de notificações:', error);
    }
  };

  const carregarNotificacoes = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/notificacoes`);
      setNotificacoes(response.data);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
    } finally {
      setLoading(false);
    }
  };

  const marcarComoLida = async (notificacaoId) => {
    try {
      await axios.put(`${API}/notificacoes/${notificacaoId}/marcar-lida`);
      
      // Atualizar localmente
      setNotificacoes(prev => 
        prev.map(n => n.id === notificacaoId ? { ...n, lida: true } : n)
      );
      
      // Atualizar count
      setCountNaoLidas(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const marcarTodasLidas = async () => {
    try {
      await axios.put(`${API}/notificacoes/marcar-todas-lidas`);
      
      // Atualizar localmente
      setNotificacoes(prev => prev.map(n => ({ ...n, lida: true })));
      setCountNaoLidas(0);
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const handleNotificacaoClick = (notificacao) => {
    // Marcar como lida
    if (!notificacao.lida) {
      marcarComoLida(notificacao.id);
    }

    // Navegar para a OS se houver
    if (notificacao.os_id) {
      setOpen(false);
      navigate(`/os/${notificacao.os_id}`);
    }
  };

  const formatarDataRelativa = (dataISO) => {
    const data = new Date(dataISO);
    const agora = new Date();
    const diffMs = agora - data;
    const diffMinutos = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMs / 3600000);
    const diffDias = Math.floor(diffMs / 86400000);

    if (diffMinutos < 1) return 'Agora';
    if (diffMinutos < 60) return `${diffMinutos}m atrás`;
    if (diffHoras < 24) return `${diffHoras}h atrás`;
    if (diffDias < 7) return `${diffDias}d atrás`;
    
    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  const getTipoIcon = (tipo) => {
    switch (tipo) {
      case 'nova_os':
        return '📋';
      case 'os_iniciada':
        return '▶️';
      case 'os_finalizada':
        return '✅';
      default:
        return '🔔';
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {countNaoLidas > 0 && (
            <Badge 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs"
            >
              {countNaoLidas > 9 ? '9+' : countNaoLidas}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-[380px] max-h-[500px] overflow-hidden p-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-slate-50">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-slate-700" />
            <h3 className="font-semibold text-slate-900">Notificações</h3>
            {countNaoLidas > 0 && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                {countNaoLidas} nova{countNaoLidas !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          {notificacoes.length > 0 && countNaoLidas > 0 && (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={marcarTodasLidas}
              className="text-xs"
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Marcar todas lidas
            </Button>
          )}
        </div>

        {/* Lista de Notificações */}
        <div className="overflow-y-auto max-h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : notificacoes.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Bell className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-600 text-sm">Nenhuma notificação</p>
            </div>
          ) : (
            <div className="divide-y">
              {notificacoes.map((notificacao) => (
                <div
                  key={notificacao.id}
                  onClick={() => handleNotificacaoClick(notificacao)}
                  className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                    !notificacao.lida ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex gap-3">
                    {/* Ícone */}
                    <div className="flex-shrink-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                        !notificacao.lida ? 'bg-blue-100' : 'bg-slate-100'
                      }`}>
                        {getTipoIcon(notificacao.tipo)}
                      </div>
                    </div>

                    {/* Conteúdo */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-semibold text-slate-900 ${
                          !notificacao.lida ? 'font-bold' : ''
                        }`}>
                          {notificacao.titulo}
                        </p>
                        {!notificacao.lida && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1"></div>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                        {notificacao.mensagem}
                      </p>
                      <p className="text-xs text-slate-500 mt-2">
                        {formatarDataRelativa(notificacao.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {notificacoes.length > 0 && (
          <div className="p-3 border-t bg-slate-50 text-center">
            <p className="text-xs text-slate-600">
              Mostrando {notificacoes.length} notificação{notificacoes.length !== 1 ? 'ões' : ''} recente{notificacoes.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default NotificationBell;
