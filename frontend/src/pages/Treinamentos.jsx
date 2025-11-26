import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GraduationCap, Plus } from 'lucide-react';

const Treinamentos = ({ user }) => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Treinamentos</h1>
          <p className="text-slate-600 mt-1">Gerencie treinamentos e certificações dos funcionários</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Plus className="w-4 h-4 mr-2" />
          Novo Treinamento
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <GraduationCap className="w-5 h-5 mr-2 text-blue-600" />
            Gestão de Treinamentos
          </CardTitle>
          <CardDescription>
            Módulo em desenvolvimento - Em breve você poderá gerenciar todos os treinamentos e certificações
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-slate-500">
            <GraduationCap className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-medium">Funcionalidade em Desenvolvimento</p>
            <p className="text-sm mt-2">O módulo de treinamentos será implementado em breve</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Treinamentos;
