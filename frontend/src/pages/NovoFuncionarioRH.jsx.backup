import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle, Circle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const NovoFuncionarioRH = ({ user }) => {
  const [etapaAtual, setEtapaAtual] = useState(0);
  const [cargos, setCargos] = useState([]);
  const [cargoSelecionado, setCargoSelecionado] = useState(null);
  
  // Estados do formulário
  const [dadosPessoais, setDadosPessoais] = useState({
    nome_completo: '',
    cpf: '',
    rg: '',
    data_nascimento: '',
    estado_civil: '',
    telefone: '',
    email: '',
    endereco_completo: '',
    cidade: '',
    estado: '',
    cep: ''
  });
  
  const [dadosContratuais, setDadosContratuais] = useState({
    data_admissao: '',
    tipo_contrato: 'CLT',
    jornada_trabalho: '44h semanais',
    turno: 'integral',
    salario: '',
    cargo_id: '',
    area_setor: ''
  });
  
  const [entrevista, setEntrevista] = useState({
    data_entrevista: new Date().toISOString().split('T')[0],
    entrevistador: user?.name || '',
    resultado: 'apto',
    resumo_entrevista: '',
    lacunas_identificadas: '',
    parecer_diretoria: '',
    aprovado_diretoria: false
  });
  
  const [integracao, setIntegracao] = useState({
    data_integracao: new Date().toISOString().split('T')[0],
    responsavel_integracao: user?.name || '',
    apresentacao_empresa: false,
    atribuicoes_operacionais: false,
    sistema_gestao_qualidade: false,
    politicas_internas: false,
    seguranca_trabalho: false,
    observacoes: ''
  });

  useEffect(() => {
    carregarCargos();
  }, []);

  const carregarCargos = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/cargos?ativo=true`);
      setCargos(response.data);
    } catch (error) {
      console.error('Erro ao carregar cargos:', error);
    }
  };

  const handleSelecionarCargo = (cargo) => {
    setCargoSelecionado(cargo);
    setDadosContratuais({
      ...dadosContratuais,
      cargo_id: cargo.id,
      area_setor: cargo.area_setor
    });
    setEtapaAtual(1);
  };

  const handleSubmit = async () => {
    try {
      // 1. Criar funcionário
      const funcionario = {
        ...dadosPessoais,
        dados_contratuais: {
          ...dadosContratuais,
          cargo_nome: cargoSelecionado.nome
        },
        situacao: 'experiencia',
        habilitado_motorista: false
      };
      
      const respFuncionario = await axios.post(`${API_URL}/api/rh/funcionarios`, funcionario);
      const funcionarioId = respFuncionario.data.funcionario.id;
      
      // 2. Criar ficha individual
      const ficha = {
        funcionario_id: funcionarioId,
        cargo_id: cargoSelecionado.id,
        cargo_nome: cargoSelecionado.nome,
        cargo_versao: cargoSelecionado.versao,
        resultado_entrevista: {
          ...entrevista,
          competencias_avaliadas: [],
          lacunas_identificadas: entrevista.lacunas_identificadas.split(',').map(l => l.trim()).filter(l => l)
        },
        checklist_integracao: integracao,
        documentos_verificados: [],
        historico_registros: []
      };
      
      await axios.post(`${API_URL}/api/fichas-individuais`, ficha);
      
      // 3. Se houver lacunas, sugerir treinamentos (implementar depois)
      
      toast.success('Funcionário cadastrado com sucesso!');
      setTimeout(() => {
        window.location.href = '/rh/funcionarios';
      }, 2000);
      
    } catch (error) {
      console.error('Erro ao cadastrar funcionário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar funcionário');
    }
  };

  const etapas = [
    { nome: 'Seleção do Cargo', concluida: etapaAtual > 0 },
    { nome: 'Dados Pessoais', concluida: etapaAtual > 1 },
    { nome: 'Dados Contratuais', concluida: etapaAtual > 2 },
    { nome: 'Entrevista', concluida: etapaAtual > 3 },
    { nome: 'Integração', concluida: etapaAtual > 4 },
    { nome: 'Revisão', concluida: false }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Cadastro de Novo Funcionário</h1>
        <p className="text-slate-600">Processo de admissão conforme PO02</p>
      </div>

      {/* Stepper */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            {etapas.map((etapa, index) => (
              <div key={index} className="flex items-center">
                <div className={`flex items-center ${index <= etapaAtual ? 'text-blue-600' : 'text-slate-400'}`}>
                  {etapa.concluida ? (
                    <CheckCircle className="h-8 w-8" />
                  ) : (
                    <Circle className="h-8 w-8" />
                  )}
                  <span className="ml-2 text-sm font-semibold">{etapa.nome}</span>
                </div>
                {index < etapas.length - 1 && (
                  <div className={`w-16 h-1 mx-4 ${etapa.concluida ? 'bg-blue-600' : 'bg-slate-300'}`} />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Conteúdo das Etapas */}
      <Card>
        <CardHeader>
          <CardTitle>{etapas[etapaAtual]?.nome}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Etapa 0: Seleção do Cargo */}
          {etapaAtual === 0 && (
            <div className="space-y-4">
              <p className="text-slate-600 mb-4">Selecione o cargo para o qual está contratando:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cargos.map(cargo => (
                  <Card 
                    key={cargo.id} 
                    className="cursor-pointer hover:shadow-lg transition-all border-2 hover:border-blue-500"
                    onClick={() => handleSelecionarCargo(cargo)}
                  >
                    <CardContent className="pt-6">
                      <h3 className="font-bold text-lg mb-2">{cargo.nome}</h3>
                      <p className="text-sm text-slate-600 mb-2">{cargo.area_setor}</p>
                      <div className="space-y-1 text-xs">
                        <div><strong>Escolaridade:</strong> {cargo.escolaridade_minima}</div>
                        <div><strong>Experiência:</strong> {cargo.experiencia_minima}</div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Etapa 1: Dados Pessoais */}
          {etapaAtual === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Nome Completo *</Label>
                  <Input value={dadosPessoais.nome_completo} onChange={(e) => setDadosPessoais({...dadosPessoais, nome_completo: e.target.value})} required />
                </div>
                <div>
                  <Label>CPF *</Label>
                  <Input value={dadosPessoais.cpf} onChange={(e) => setDadosPessoais({...dadosPessoais, cpf: e.target.value})} required />
                </div>
                <div>
                  <Label>RG *</Label>
                  <Input value={dadosPessoais.rg} onChange={(e) => setDadosPessoais({...dadosPessoais, rg: e.target.value})} required />
                </div>
                <div>
                  <Label>Data de Nascimento *</Label>
                  <Input type="date" value={dadosPessoais.data_nascimento} onChange={(e) => setDadosPessoais({...dadosPessoais, data_nascimento: e.target.value})} required />
                </div>
                <div>
                  <Label>Estado Civil *</Label>
                  <select className="w-full p-2 border rounded" value={dadosPessoais.estado_civil} onChange={(e) => setDadosPessoais({...dadosPessoais, estado_civil: e.target.value})}>
                    <option value="">Selecione...</option>
                    <option value="Solteiro(a)">Solteiro(a)</option>
                    <option value="Casado(a)">Casado(a)</option>
                    <option value="Divorciado(a)">Divorciado(a)</option>
                    <option value="Viúvo(a)">Viúvo(a)</option>
                  </select>
                </div>
                <div>
                  <Label>Telefone *</Label>
                  <Input value={dadosPessoais.telefone} onChange={(e) => setDadosPessoais({...dadosPessoais, telefone: e.target.value})} required />
                </div>
                <div>
                  <Label>Email *</Label>
                  <Input type="email" value={dadosPessoais.email} onChange={(e) => setDadosPessoais({...dadosPessoais, email: e.target.value})} required />
                </div>
                <div className="col-span-2">
                  <Label>Endereço Completo *</Label>
                  <Input value={dadosPessoais.endereco_completo} onChange={(e) => setDadosPessoais({...dadosPessoais, endereco_completo: e.target.value})} required />
                </div>
                <div>
                  <Label>Cidade *</Label>
                  <Input value={dadosPessoais.cidade} onChange={(e) => setDadosPessoais({...dadosPessoais, cidade: e.target.value})} required />
                </div>
                <div>
                  <Label>Estado *</Label>
                  <Input value={dadosPessoais.estado} onChange={(e) => setDadosPessoais({...dadosPessoais, estado: e.target.value})} required />
                </div>
                <div>
                  <Label>CEP *</Label>
                  <Input value={dadosPessoais.cep} onChange={(e) => setDadosPessoais({...dadosPessoais, cep: e.target.value})} required />
                </div>
              </div>
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setEtapaAtual(0)}>Voltar</Button>
                <Button onClick={() => setEtapaAtual(2)}>Próximo</Button>
              </div>
            </div>
          )}

          {/* Etapa 2: Dados Contratuais */}
          {etapaAtual === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data de Admissão *</Label>
                  <Input type="date" value={dadosContratuais.data_admissao} onChange={(e) => setDadosContratuais({...dadosContratuais, data_admissao: e.target.value})} required />
                </div>
                <div>
                  <Label>Tipo de Contrato *</Label>
                  <select className="w-full p-2 border rounded" value={dadosContratuais.tipo_contrato} onChange={(e) => setDadosContratuais({...dadosContratuais, tipo_contrato: e.target.value})}>
                    <option value="CLT">CLT</option>
                    <option value="PJ">PJ</option>
                    <option value="Temporario">Temporário</option>
                    <option value="Estagio">Estágio</option>
                  </select>
                </div>
                <div>
                  <Label>Jornada de Trabalho *</Label>
                  <Input value={dadosContratuais.jornada_trabalho} onChange={(e) => setDadosContratuais({...dadosContratuais, jornada_trabalho: e.target.value})} />
                </div>
                <div>
                  <Label>Turno *</Label>
                  <select className="w-full p-2 border rounded" value={dadosContratuais.turno} onChange={(e) => setDadosContratuais({...dadosContratuais, turno: e.target.value})}>
                    <option value="manha">Manhã</option>
                    <option value="tarde">Tarde</option>
                    <option value="noite">Noite</option>
                    <option value="integral">Integral</option>
                  </select>
                </div>
                <div>
                  <Label>Salário (R$) *</Label>
                  <Input type="number" step="0.01" value={dadosContratuais.salario} onChange={(e) => setDadosContratuais({...dadosContratuais, salario: e.target.value})} required />
                </div>
              </div>
              <div className="p-4 bg-blue-50 rounded">
                <h3 className="font-semibold mb-2">Cargo Selecionado:</h3>
                <p><strong>{cargoSelecionado?.nome}</strong> - {cargoSelecionado?.area_setor}</p>
              </div>
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setEtapaAtual(1)}>Voltar</Button>
                <Button onClick={() => setEtapaAtual(3)}>Próximo</Button>
              </div>
            </div>
          )}

          {/* Etapa 3: Entrevista */}
          {etapaAtual === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data da Entrevista *</Label>
                  <Input type="date" value={entrevista.data_entrevista} onChange={(e) => setEntrevista({...entrevista, data_entrevista: e.target.value})} />
                </div>
                <div>
                  <Label>Resultado *</Label>
                  <select className="w-full p-2 border rounded" value={entrevista.resultado} onChange={(e) => setEntrevista({...entrevista, resultado: e.target.value})}>
                    <option value="apto">Apto</option>
                    <option value="apto_com_capacitacao">Apto com necessidade de capacitação</option>
                    <option value="inapto">Inapto</option>
                  </select>
                </div>
              </div>
              <div>
                <Label>Resumo da Entrevista *</Label>
                <textarea className="w-full p-2 border rounded" rows="4" value={entrevista.resumo_entrevista} onChange={(e) => setEntrevista({...entrevista, resumo_entrevista: e.target.value})} />
              </div>
              <div>
                <Label>Lacunas Identificadas (separadas por vírgula)</Label>
                <Input value={entrevista.lacunas_identificadas} onChange={(e) => setEntrevista({...entrevista, lacunas_identificadas: e.target.value})} placeholder="NR10, Excel avançado" />
              </div>
              <div>
                <Label>Parecer da Diretoria *</Label>
                <textarea className="w-full p-2 border rounded" rows="3" value={entrevista.parecer_diretoria} onChange={(e) => setEntrevista({...entrevista, parecer_diretoria: e.target.value})} />
              </div>
              <div className="flex items-center space-x-2">
                <input type="checkbox" id="aprovado" checked={entrevista.aprovado_diretoria} onChange={(e) => setEntrevista({...entrevista, aprovado_diretoria: e.target.checked})} />
                <Label htmlFor="aprovado">Aprovado pela Diretoria</Label>
              </div>
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setEtapaAtual(2)}>Voltar</Button>
                <Button onClick={() => setEtapaAtual(4)}>Próximo</Button>
              </div>
            </div>
          )}

          {/* Etapa 4: Integração */}
          {etapaAtual === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <Label>Data da Integração *</Label>
                  <Input type="date" value={integracao.data_integracao} onChange={(e) => setIntegracao({...integracao, data_integracao: e.target.value})} />
                </div>
                <div>
                  <Label>Responsável pela Integração *</Label>
                  <Input value={integracao.responsavel_integracao} onChange={(e) => setIntegracao({...integracao, responsavel_integracao: e.target.value})} />
                </div>
              </div>
              
              <div className="space-y-3 p-4 bg-slate-50 rounded">
                <h3 className="font-semibold mb-3">Checklist de Integração (PO02 - Item 4.2)</h3>
                
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="apresentacao" checked={integracao.apresentacao_empresa} onChange={(e) => setIntegracao({...integracao, apresentacao_empresa: e.target.checked})} />
                  <Label htmlFor="apresentacao">Apresentação da empresa</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="atribuicoes" checked={integracao.atribuicoes_operacionais} onChange={(e) => setIntegracao({...integracao, atribuicoes_operacionais: e.target.checked})} />
                  <Label htmlFor="atribuicoes">Atribuições operacionais</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="sgq" checked={integracao.sistema_gestao_qualidade} onChange={(e) => setIntegracao({...integracao, sistema_gestao_qualidade: e.target.checked})} />
                  <Label htmlFor="sgq">Sistema de Gestão da Qualidade</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="politicas" checked={integracao.politicas_internas} onChange={(e) => setIntegracao({...integracao, politicas_internas: e.target.checked})} />
                  <Label htmlFor="politicas">Políticas internas</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="seguranca" checked={integracao.seguranca_trabalho} onChange={(e) => setIntegracao({...integracao, seguranca_trabalho: e.target.checked})} />
                  <Label htmlFor="seguranca">Segurança do trabalho</Label>
                </div>
              </div>
              
              <div>
                <Label>Observações</Label>
                <textarea className="w-full p-2 border rounded" rows="3" value={integracao.observacoes} onChange={(e) => setIntegracao({...integracao, observacoes: e.target.value})} />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setEtapaAtual(3)}>Voltar</Button>
                <Button onClick={() => setEtapaAtual(5)}>Próximo</Button>
              </div>
            </div>
          )}

          {/* Etapa 5: Revisão */}
          {etapaAtual === 5 && (
            <div className="space-y-6">
              <div className="p-4 bg-green-50 rounded">
                <h3 className="font-bold text-lg mb-2">✅ Revisão Final</h3>
                <p className="text-sm text-slate-600">Revise todos os dados antes de finalizar o cadastro</p>
              </div>
              
              <div className="space-y-4">
                <div className="p-4 border rounded">
                  <h4 className="font-semibold mb-2">Dados Pessoais</h4>
                  <p><strong>{dadosPessoais.nome_completo}</strong></p>
                  <p className="text-sm">CPF: {dadosPessoais.cpf} | RG: {dadosPessoais.rg}</p>
                  <p className="text-sm">{dadosPessoais.email} | {dadosPessoais.telefone}</p>
                </div>
                
                <div className="p-4 border rounded">
                  <h4 className="font-semibold mb-2">Cargo e Contrato</h4>
                  <p><strong>{cargoSelecionado?.nome}</strong> - {cargoSelecionado?.area_setor}</p>
                  <p className="text-sm">{dadosContratuais.tipo_contrato} | R$ {dadosContratuais.salario}</p>
                  <p className="text-sm">Admissão: {new Date(dadosContratuais.data_admissao).toLocaleDateString('pt-BR')}</p>
                </div>
                
                <div className="p-4 border rounded">
                  <h4 className="font-semibold mb-2">Resultado da Seleção</h4>
                  <p><strong>Resultado:</strong> {entrevista.resultado.replace('_', ' ').toUpperCase()}</p>
                  <p><strong>Aprovado pela Diretoria:</strong> {entrevista.aprovado_diretoria ? 'Sim' : 'Não'}</p>
                  {entrevista.lacunas_identificadas && (
                    <p className="text-sm mt-2"><strong>Lacunas:</strong> {entrevista.lacunas_identificadas}</p>
                  )}
                </div>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setEtapaAtual(4)}>Voltar</Button>
                <Button onClick={handleSubmit} className="bg-green-600 hover:bg-green-700">
                  Finalizar Cadastro
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default NovoFuncionarioRH;
