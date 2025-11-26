import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Route, Plus } from 'lucide-react';

const Viagens = ({ user }) => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Viagens</h1>
          <p className="text-slate-600 mt-1">Gerencie e rastreie as viagens da frota</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Nova Viagem
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Route className="w-5 h-5 mr-2 text-blue-600" />
            Gestão de Viagens
          </CardTitle>
          <CardDescription>
            Módulo em desenvolvimento - Em breve você poderá registrar e acompanhar todas as viagens
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-slate-500">
            <Route className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-medium">Funcionalidade em Desenvolvimento</p>
            <p className="text-sm mt-2">O módulo de viagens será implementado em breve</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Viagens;
