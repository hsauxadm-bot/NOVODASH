import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Wrench, Plus, Phone, Mail, MapPin } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Oficinas = ({ user }) => {
  const [oficinas, setOficinas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ nome: '', telefone: '', endereco: '', cidade: '', estado: '' });

  useEffect(() => {
    carregarOficinas();
  }, []);

  const carregarOficinas = async () => {
    try {
      const response = await axios.get(`${API}/oficinas`);
      setOficinas(response.data || []);
    } catch (error) {
      toast.error('Erro ao carregar oficinas');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/oficinas`, formData);
      toast.success('Oficina cadastrada!');
      setDialogOpen(false);
      setFormData({ nome: '', telefone: '', endereco: '', cidade: '', estado: '' });
      carregarOficinas();
    } catch (error) {
      toast.error('Erro ao cadastrar oficina');
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Oficinas Parceiras</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600"><Plus className="w-4 h-4 mr-2" />Nova Oficina</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Cadastrar Oficina</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label>Nome *</Label><Input value={formData.nome} onChange={(e) => setFormData({...formData, nome: e.target.value})} required /></div>
              <div><Label>Telefone *</Label><Input value={formData.telefone} onChange={(e) => setFormData({...formData, telefone: e.target.value})} required /></div>
              <div><Label>Endereço</Label><Input value={formData.endereco} onChange={(e) => setFormData({...formData, endereco: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Cidade</Label><Input value={formData.cidade} onChange={(e) => setFormData({...formData, cidade: e.target.value})} /></div>
                <div><Label>Estado</Label><Input value={formData.estado} onChange={(e) => setFormData({...formData, estado: e.target.value})} maxLength={2} /></div>
              </div>
              <div className="flex gap-3"><Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancelar</Button><Button type="submit" className="flex-1 bg-blue-600">Salvar</Button></div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? <div>Carregando...</div> : oficinas.length === 0 ? <div>Nenhuma oficina cadastrada</div> : oficinas.map((oficina) => (
          <Card key={oficina.id}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-orange-100 p-3 rounded-lg"><Wrench className="w-6 h-6 text-orange-600" /></div>
                <h3 className="font-semibold text-lg">{oficina.nome}</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4" />{oficina.telefone}</div>
                {oficina.email && <div className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4" />{oficina.email}</div>}
                {oficina.endereco && <div className="flex items-center gap-2 text-slate-600"><MapPin className="w-4 h-4" />{oficina.endereco}, {oficina.cidade}/{oficina.estado}</div>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Oficinas;