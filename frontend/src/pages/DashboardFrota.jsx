import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Truck, Fuel, Wrench, AlertCircle, DollarSign, TrendingUp } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DashboardFrota = ({ user }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const [veiculosRes, custosRes, consumoRes] = await Promise.all([
        axios.get(`${API}/veiculos`),
        axios.get(`${API}/relatorios/custo-frota`),
        axios.get(`${API}/relatorios/consumo-combustivel`)
      ]);

      const veiculos = veiculosRes.data || [];
      
      setStats({
        total_veiculos: veiculos.length,
        disponiveis: veiculos.filter(v => v.status === 'disponivel').length,
        em_uso: veiculos.filter(v => v.status === 'em_uso').length,
        manutencao: veiculos.filter(v => v.status === 'manutencao').length,
        com_alerta: veiculos.filter(v => v.tem_alerta).length,
        custos: custosRes.data,
        consumo: consumoRes.data
      });
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  };

  if (loading) {
    return <div className="p-6">Carregando...</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard de Frota</h1>
        <p className="text-slate-600">Vis\u00e3o geral da frota de ve\u00edculos</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total de Ve\u00edculos</p>
                <p className="text-3xl font-bold text-slate-900">{stats?.total_veiculos || 0}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Truck className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Dispon\u00edveis</p>
                <p className="text-3xl font-bold text-green-600">{stats?.disponiveis || 0}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <Truck className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Em Manuten\u00e7\u00e3o</p>
                <p className="text-3xl font-bold text-yellow-600">{stats?.manutencao || 0}</p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-lg">
                <Wrench className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Com Alerta</p>
                <p className="text-3xl font-bold text-red-600">{stats?.com_alerta || 0}</p>
              </div>
              <div className="bg-red-100 p-3 rounded-lg">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Custos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Custos da Frota
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
              <span className="text-slate-600">Abastecimento</span>
              <span className="font-semibold">{formatCurrency(stats?.custos?.total_abastecimento)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
              <span className="text-slate-600">Manuten\u00e7\u00f5es</span>
              <span className="font-semibold">{formatCurrency(stats?.custos?.total_manutencoes)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
              <span className="text-slate-600">Multas</span>
              <span className="font-semibold">{formatCurrency(stats?.custos?.total_multas)}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-blue-50 rounded border-2 border-blue-200">
              <span className="font-semibold text-blue-900">Total Geral</span>
              <span className="font-bold text-xl text-blue-900">{formatCurrency(stats?.custos?.total_geral)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Fuel className="w-5 h-5" />
              Consumo de Combust\u00edvel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
              <span className="text-slate-600">Total de Litros</span>
              <span className="font-semibold">{stats?.consumo?.total_litros?.toFixed(2) || 0} L</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
              <span className="text-slate-600">Gasto Total</span>
              <span className="font-semibold">{formatCurrency(stats?.consumo?.total_gasto)}</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-green-50 rounded border-2 border-green-200">
              <span className="font-semibold text-green-900">M\u00e9dia km/L</span>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span className="font-bold text-xl text-green-900">{stats?.consumo?.media_km_l || 0} km/L</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardFrota;
