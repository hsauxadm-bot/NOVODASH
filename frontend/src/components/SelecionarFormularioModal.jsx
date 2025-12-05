import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const SelecionarFormularioModal = ({ isOpen, onClose, funcionario }) => {
  const [formularios, setFormularios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gerando, setGerando] = useState(null);

  useEffect(() => {
    if (isOpen) {
      carregarFormularios();
    }
  }, [isOpen]);

  const carregarFormularios = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/formularios/`);
      // Filtrar apenas formulários ativos
      const formulariosAtivos = response.data.filter(f => f.status === 'ativo');
      setFormularios(formulariosAtivos);
    } catch (error) {
      console.error('Erro ao carregar formulários:', error);
      toast.error('Erro ao carregar formulários disponíveis');
    } finally {
      setLoading(false);
    }
  };

  const handleGerarFormulario = async (formulario) => {
    try {
      setGerando(formulario.id);
      
      // Fazer requisição para gerar o PDF
      const response = await axios.post(
        `${API_URL}/api/rh/funcionarios/${funcionario.id}/gerar-formulario`,
        { template_codigo: formulario.codigo },
        { responseType: 'blob' }
      );

      // Criar URL para download do blob
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${formulario.codigo}_${funcionario.nome_completo}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Formulário ${formulario.codigo} gerado com sucesso!`);
    } catch (error) {
      console.error('Erro ao gerar formulário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao gerar formulário');
    } finally {
      setGerando(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerar Formulário</DialogTitle>
          <DialogDescription>
            Selecione o formulário que deseja gerar para <strong>{funcionario?.nome_completo}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : formularios.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 mb-2">Nenhum formulário disponível</p>
              <p className="text-sm text-slate-500">
                Cadastre formulários em Gestão Administrativa → Controle de Formulários
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {formularios.map((formulario) => (
                <Card
                  key={formulario.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => !gerando && handleGerarFormulario(formulario)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-blue-50 rounded flex items-center justify-center">
                          {formulario.logo_url ? (
                            <img
                              src={`${API_URL}${formulario.logo_url}`}
                              alt="Logo"
                              className="w-10 h-10 object-contain"
                            />
                          ) : (
                            <FileText className="w-6 h-6 text-blue-600" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-slate-900">
                              {formulario.codigo}
                            </h3>
                            <Badge className="bg-green-500">
                              Rev. {formulario.revisao_atual}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600">{formulario.nome}</p>
                          <p className="text-xs text-slate-500 mt-1">{formulario.tipo}</p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        disabled={gerando === formulario.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleGerarFormulario(formulario);
                        }}
                      >
                        {gerando === formulario.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Gerando...
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4 mr-2" />
                            Gerar PDF
                          </>
                        )}
                      </Button>
                    </div>
                    {formulario.descricao && (
                      <p className="text-sm text-slate-500 mt-2 pl-16">
                        {formulario.descricao}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SelecionarFormularioModal;
