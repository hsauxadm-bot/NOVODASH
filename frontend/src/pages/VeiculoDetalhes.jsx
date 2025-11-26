import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Truck, ArrowLeft, Wrench, AlertTriangle, DollarSign, MapPin, Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const VeiculoDetalhes = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [veiculo, setVeiculo] = useState(null);
  const [jornadas, setJornadas] = useState([]);
  const [manutencoes, setManutencoes] = useState([]);
  const [multas, setMultas] = useState([]);
  const [despesas, setDespesas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarDados();
  }, [id]);

  const carregarDados = async () => {
    try {
      const [veiculoRes, jornadasRes, manutencoesRes, multasRes, despesasRes] = await Promise.all([
        axios.get(`${API_URL}/api/veiculos`),
        axios.get(`${API_URL}/api/jornadas?veiculo_id=${id}`),
        axios.get(`${API_URL}/api/manutencoes?veiculo_id=${id}`),
        axios.get(`${API_URL}/api/multas?veiculo_id=${id}`),
        axios.get(`${API_URL}/api/despesas-viagem?veiculo_id=${id}`)
      ]);
      
      const veiculoEncontrado = veiculoRes.data.find(v => v.id === id);
      setVeiculo(veiculoEncontrado);
      setJornadas(jornadasRes.data);
      setManutencoes(manutencoesRes.data);
      setMultas(multasRes.data);
      setDespesas(despesasRes.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar detalhes do veículo');
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (dataISO) => {
    if (!dataISO) return '-';
    const data = new Date(dataISO);
    return data.toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status) => {
    const badges = {
      disponivel: <Badge className="bg-green-500">Disponível</Badge>,
      em_uso: <Badge className="bg-blue-500">Em Uso</Badge>,
      manutencao: <Badge className="bg-yellow-500">Manutenção</Badge>,
      inativo: <Badge className="bg-gray-500">Inativo</Badge>
    };
    return badges[status] || <Badge>{status}</Badge>;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  }

  if (!veiculo) {
    return (
      <div className="p-6">
        <Button onClick={() => navigate('/frota')} variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div className="text-center py-12">
          <AlertTriangle className="h-16 w-16 mx-auto mb-4 text-red-500" />
          <h2 className="text-2xl font-bold mb-2">Veículo não encontrado</h2>
        </div>
      </div>
    );
  }

  const kmRestanteTrocaOleo = veiculo.km_proxima_troca_oleo - veiculo.km_atual;
  const totalDespesas = despesas.reduce((sum, d) => sum + d.valor, 0);
  const totalMultas = multas.filter(m => !m.paga).reduce((sum, m) => sum + m.valor, 0);
  const totalKmRodados = jornadas.reduce((sum, j) => sum + (j.km_rodados || 0), 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <Button onClick={() => navigate('/frota')} variant="outline" size="sm" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
              <Truck className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{veiculo.placa}</h1>
              <p className="text-lg text-slate-600">{veiculo.modelo}</p>
            </div>
            {veiculo.tem_alerta && (
              <AlertTriangle className="h-8 w-8 text-red-500" />
            )}
          </div>
        </div>
        {getStatusBadge(veiculo.status)}
      </div>

      {/* Informações Básicas */}
      <Card>
        <CardHeader>
          <CardTitle>Informações do Veículo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <div className="text-sm text-slate-600">Ano</div>
              <div className="text-xl font-bold">{veiculo.ano}</div>
            </div>
            <div>
              <div className="text-sm text-slate-600">Cor</div>
              <div className="text-xl font-bold">{veiculo.cor}</div>
            </div>
            <div>
              <div className="text-sm text-slate-600">KM Atual</div>
              <div className="text-xl font-bold text-blue-600">{veiculo.km_atual.toLocaleString('pt-BR')}</div>
            </div>
            <div>
              <div className="text-sm text-slate-600">KM Inicial</div>
              <div className="text-xl font-bold">{veiculo.km_inicial.toLocaleString('pt-BR')}</div>
            </div>
          </div>

          {veiculo.motorista_atual_nome && (
            <div className="mt-6 p-4 bg-blue-50 rounded">
              <div className="text-sm text-slate-600">Motorista Atual</div>
              <div className="text-lg font-bold text-blue-700">{veiculo.motorista_atual_nome}</div>
            </div>
          )}

          {veiculo.tem_alerta && (
            <div className="mt-4 p-4 bg-red-50 rounded border border-red-200">
              <div className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="h-5 w-5" />
                <span className="font-semibold">{veiculo.alerta_tipo?.toUpperCase()}</span>
              </div>
              <div className="text-sm text-red-600 mt-1">{veiculo.alerta_descricao}</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Total Rodado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalKmRodados.toLocaleString('pt-BR')} km</div>
            <div className="text-xs text-slate-500">{jornadas.length} jornada(s)</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Próxima Troca Óleo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${kmRestanteTrocaOleo <= 1000 ? 'text-red-600' : 'text-slate-900'}`}>
              {kmRestanteTrocaOleo.toLocaleString('pt-BR')} km
            </div>
            <div className="text-xs text-slate-500">
              {kmRestanteTrocaOleo <= 1000 && '⚠️ Atenção necessária'}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Despesas Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">R$ {totalDespesas.toFixed(2)}</div>
            <div className="text-xs text-slate-500">{despesas.length} despesa(s)</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600">Multas Pendentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">R$ {totalMultas.toFixed(2)}</div>
            <div className="text-xs text-slate-500">{multas.filter(m => !m.paga).length} multa(s)</div>
          </CardContent>
        </Card>
      </div>

      {/* Histórico de Jornadas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Histórico de Jornadas ({jornadas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {jornadas.length === 0 ? (
            <p className="text-center text-slate-500 py-4">Nenhuma jornada registrada</p>
          ) : (
            <div className="space-y-3">
              {jornadas.slice(0, 10).map(jornada => (
                <div key={jornada.id} className={`p-3 rounded border ${jornada.ativa ? 'border-green-500 bg-green-50' : 'border-slate-200'}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{jornada.motorista_nome}</span>
                        {jornada.ativa && <Badge className="bg-green-500">Ativa</Badge>}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-slate-600">Início: </span>
                          <span>{formatarData(jornada.data_inicio)}</span>
                        </div>
                        {jornada.data_fim && (
                          <div>
                            <span className="text-slate-600">Fim: </span>
                            <span>{formatarData(jornada.data_fim)}</span>
                          </div>
                        )}
                      </div>
                      {jornada.km_rodados && (
                        <div className="text-sm mt-1">
                          <span className="text-slate-600">KM Rodados: </span>
                          <span className="font-semibold text-blue-600">{jornada.km_rodados.toLocaleString('pt-BR')} km</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manutenções */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Wrench className="h-5 w-5 mr-2" />
            Manutenções ({manutencoes.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {manutencoes.length === 0 ? (
            <p className="text-center text-slate-500 py-4">Nenhuma manutenção registrada</p>
          ) : (
            <div className="space-y-3">
              {manutencoes.map(man => (
                <div key={man.id} className="p-3 rounded border border-slate-200">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-semibold">{man.tipo.replace('_', ' ').toUpperCase()}</div>
                      <div className="text-sm text-slate-600">{man.descricao}</div>
                      <div className="text-xs text-slate-500 mt-1">
                        {formatarData(man.data)} - KM: {man.km_realizada.toLocaleString('pt-BR')}
                      </div>
                      {man.oficina && (
                        <div className="text-xs text-slate-500">Oficina: {man.oficina}</div>
                      )}
                    </div>
                    {man.valor && (
                      <div className="text-right">
                        <div className="font-bold text-slate-900">R$ {man.valor.toFixed(2)}</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Multas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2" />
            Multas ({multas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {multas.length === 0 ? (
            <p className="text-center text-slate-500 py-4">Nenhuma multa registrada</p>
          ) : (
            <div className="space-y-3">
              {multas.map(multa => (
                <div key={multa.id} className={`p-3 rounded border ${multa.paga ? 'border-slate-200' : 'border-red-300 bg-red-50'}`}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{multa.descricao_infracao}</span>
                        {!multa.paga && <Badge variant="destructive">Pendente</Badge>}
                        {multa.paga && <Badge className="bg-green-500">Paga</Badge>}
                      </div>
                      <div className="text-sm text-slate-600">
                        {formatarData(multa.data_infracao)} - {multa.local}
                      </div>
                      <div className="text-sm text-slate-600">
                        Motorista: {multa.motorista_nome}
                      </div>
                      {multa.pontos_cnh && (
                        <div className="text-xs text-red-600 mt-1">
                          {multa.pontos_cnh} pontos na CNH
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-red-600">R$ {multa.valor.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Despesas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <DollarSign className="h-5 w-5 mr-2" />
            Despesas ({despesas.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {despesas.length === 0 ? (
            <p className="text-center text-slate-500 py-4">Nenhuma despesa registrada</p>
          ) : (
            <div className="space-y-3">
              {despesas.slice(0, 10).map(despesa => (
                <div key={despesa.id} className="p-3 rounded border border-slate-200">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge>{despesa.tipo}</Badge>
                        {despesa.alerta_extrapolacao && (
                          <Badge variant="destructive">Extrapolado</Badge>
                        )}
                      </div>
                      <div className="text-sm text-slate-600">{despesa.descricao}</div>
                      <div className="text-xs text-slate-500">{formatarData(despesa.data)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">R$ {despesa.valor.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Licenciamento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Licenciamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-slate-600">Data de Vencimento</div>
              <div className="text-lg font-bold">
                {veiculo.data_vencimento_licenciamento ? formatarData(veiculo.data_vencimento_licenciamento) : 'Não definido'}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-600">Status</div>
              <div>
                {veiculo.licenciamento_pago ? (
                  <Badge className="bg-green-500">Pago</Badge>
                ) : (
                  <Badge variant="destructive">Pendente</Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VeiculoDetalhes;
