import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const etapaColors = {
  prospeccao: 'bg-slate-100 text-slate-800',
  orcamento: 'bg-blue-100 text-blue-800',
  negociacao: 'bg-purple-100 text-purple-800',
  fechamento: 'bg-green-100 text-green-800',
  perdido: 'bg-red-100 text-red-800'
};

const etapaLabels = {
  prospeccao: 'Prospecção',
  orcamento: 'Orçamento',
  negociacao: 'Negociação',
  fechamento: 'Fechamento',
  perdido: 'Perdido'
};

const Leads = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    telefone: '',
    etapa: 'prospeccao',
    observacoes: ''
  });

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API}/leads`);
      setLeads(response.data);
    } catch (error) {
      console.error('Error fetching leads:', error);
      toast.error('Erro ao carregar leads');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    
    try {
      await axios.post(`${API}/leads`, formData);
      
      toast.success('Lead criado com sucesso!');
      setDialogOpen(false);
      setFormData({
        nome: '',
        email: '',
        telefone: '',
        etapa: 'prospeccao',
        observacoes: ''
      });
      
      fetchLeads();
    } catch (error) {
      console.error('Error creating lead:', error);
      toast.error('Erro ao criar lead');
    }
  };

  const leadsByEtapa = {
    prospeccao: leads.filter(l => l.etapa === 'prospeccao'),
    orcamento: leads.filter(l => l.etapa === 'orcamento'),
    negociacao: leads.filter(l => l.etapa === 'negociacao'),
    fechamento: leads.filter(l => l.etapa === 'fechamento'),
    perdido: leads.filter(l => l.etapa === 'perdido')
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="leads-page-title">Leads</h1>
          <p className="text-slate-600 mt-1">Funil de vendas e prospects</p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700" data-testid="add-lead-button">
              <Plus className="mr-2 h-4 w-4" />
              Novo Lead
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Lead</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateLead} className="space-y-4">
              <div>
                <Label htmlFor="nome">Nome</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({...formData, nome: e.target.value})}
                  placeholder="Nome do lead"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="email@exemplo.com"
                  />
                </div>

                <div>
                  <Label htmlFor="telefone">Telefone</Label>
                  <Input
                    id="telefone"
                    value={formData.telefone}
                    onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    placeholder="(11) 99999-9999"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="etapa">Etapa</Label>
                <Select value={formData.etapa} onValueChange={(value) => setFormData({...formData, etapa: value})} required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prospeccao">Prospecção</SelectItem>
                    <SelectItem value="orcamento">Orçamento</SelectItem>
                    <SelectItem value="negociacao">Negociação</SelectItem>
                    <SelectItem value="fechamento">Fechamento</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
                  placeholder="Notas sobre o lead..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  Criar Lead
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {Object.entries(leadsByEtapa).map(([etapa, leadsEtapa]) => (
          <div key={etapa} className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <h3 className="font-semibold text-slate-900">{etapaLabels[etapa]}</h3>
              <Badge className={etapaColors[etapa]}>{leadsEtapa.length}</Badge>
            </div>
            
            <div className="space-y-2">
              {leadsEtapa.length === 0 ? (
                <Card>
                  <CardContent className="pt-4 text-center text-sm text-slate-400">
                    Nenhum lead
                  </CardContent>
                </Card>
              ) : (
                leadsEtapa.map((lead) => (
                  <Card key={lead.id} className="hover:shadow-md transition-shadow" data-testid={`lead-card-${lead.id}`}>
                    <CardContent className="pt-4">
                      <div className="flex items-start space-x-2 mb-2">
                        <UserPlus className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm text-slate-900 truncate">{lead.nome}</h4>
                        </div>
                      </div>
                      <div className="space-y-1 text-xs text-slate-600">
                        {lead.email && <p className="truncate">{lead.email}</p>}
                        <p>{lead.telefone}</p>
                        {lead.observacoes && (
                          <p className="text-slate-500 line-clamp-2 mt-2">{lead.observacoes}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Leads;
