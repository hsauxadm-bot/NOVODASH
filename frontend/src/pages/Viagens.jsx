import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Route, MapPin, Calendar, Plus, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Viagens = ({ user }) => {
  const [viagens, setViagens] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    origem: '',
    destino: '',
    data_saida: '',
    km_inicial: '',
    motorista_nome: user?.name || '',
    proposito: ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [viagensRes, veicRes] = await Promise.all([
        axios.get(`${API}/viagens`),
        axios.get(`${API}/veiculos`)
      ]);
      setViagens(viagensRes.data || []);
      setVeiculos(veicRes.data || []);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Viagens</h1>
      <Card>
        <CardHeader><CardTitle>Histórico de Viagens</CardTitle></CardHeader>
        <CardContent>
          {loading ? <div>Carregando...</div> : viagens.length === 0 ? <div className="text-center py-8 text-slate-500">Nenhuma viagem registrada</div> : (
            <div className="space-y-3">
              {viagens.map((viagem) => (
                <Card key={viagem.id} className="bg-slate-50">
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Route className="w-4 h-4 text-blue-600" />
                          <span className="font-semibold">{viagem.veiculo_placa}</span>
                          {viagem.finalizada ? <Badge className="bg-green-500">Finalizada</Badge> : <Badge className="bg-blue-500">Em Andamento</Badge>}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <MapPin className="w-4 h-4" />
                          <span>{viagem.origem} → {viagem.destino}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Calendar className="w-4 h-4" />
                          <span>Saída: {formatDate(viagem.data_saida)}</span>
                        </div>
                        {viagem.data_chegada && <div className="text-sm text-slate-600 ml-6">Chegada: {formatDate(viagem.data_chegada)}</div>}
                      </div>
                      <div className="text-right">
                        {viagem.km_rodados && (
                          <div>
                            <p className="text-sm text-slate-600">KM Rodados</p>
                            <p className="text-xl font-bold">{viagem.km_rodados.toFixed(0)} km</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Viagens;