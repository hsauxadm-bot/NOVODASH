import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Fuel, TrendingUp, Plus, Droplet } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Abastecimentos = ({ user }) => {
  const [abastecimentos, setAbastecimentos] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    veiculo_id: '',
    data: new Date().toISOString().split('T')[0],
    litros: '',
    valor_total: '',
    km_atual: '',
    posto: '',
    motorista_nome: user?.name || ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [abastRes, veicRes] = await Promise.all([
        axios.get(`${API}/abastecimentos`),
        axios.get(`${API}/veiculos`)
      ]);
      setAbastecimentos(abastRes.data || []);
      setVeiculos(veicRes.data || []);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('pt-BR');

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Abastecimentos</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Histórico de Abastecimentos</CardTitle></CardHeader>
          <CardContent>
            {loading ? <div>Carregando...</div> : abastecimentos.length === 0 ? <div className="text-center py-8 text-slate-500">Nenhum abastecimento registrado</div> : (
              <div className="space-y-3">
                {abastecimentos.map((abast) => (
                  <Card key={abast.id} className="bg-slate-50">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{abast.veiculo_placa}</p>
                          <p className="text-sm text-slate-600">{formatDate(abast.data)}</p>
                          <p className="text-xs text-slate-500">{abast.motorista_nome}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatCurrency(abast.valor_total)}</p>
                          <p className="text-sm text-slate-600">{abast.litros.toFixed(2)} L</p>
                          {abast.km_l && (
                            <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
                              <TrendingUp className="w-3 h-3" />
                              {abast.km_l.toFixed(2)} km/L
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
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Fuel className="w-5 h-5" />Estatísticas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-blue-50 rounded">
              <p className="text-sm text-slate-600">Total Abastecido</p>
              <p className="text-2xl font-bold text-blue-600">{abastecimentos.reduce((sum, a) => sum + a.litros, 0).toFixed(2)} L</p>
            </div>
            <div className="p-3 bg-green-50 rounded">
              <p className="text-sm text-slate-600">Gasto Total</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(abastecimentos.reduce((sum, a) => sum + a.valor_total, 0))}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Abastecimentos;