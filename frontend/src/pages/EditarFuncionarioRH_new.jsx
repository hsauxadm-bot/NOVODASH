import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Save, ArrowLeft, Upload, X } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const EditarFuncionarioRH = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [cargos, setCargos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  
  const [formData, setFormData] = useState({
    // Dados Básicos
    nome_completo: '',
    matricula: '',
    foto_url: '',
    
    // Dados Pessoais
    data_nascimento: '',
    idade: '',
    local_nascimento: '',
    nacionalidade: 'Brasileira',
    estado_civil: '',
    nome_pai: '',
    nome_mae: '',
    
    // Documentação
    cpf: '',
    rg: '',
    rg_orgao_emissor: '',
    rg_data_emissao: '',
    ctps: '',
    ctps_serie: '',
    ctps_uf: '',
    reservista: '',
    reservista_categoria: '',
    titulo_eleitor: '',
    titulo_zona: '',
    titulo_secao: '',
    
    // Características Físicas
    cor: '',
    altura: '',
    peso: '',
    cabelos: '',
    olhos: '',
    sinais_particulares: '',
    possui_deficiencia: false,
    tipo_deficiencia: '',
    
    // Endereço
    endereco_completo: '',
    bairro: '',
    cidade: '',
    estado: '',
    cep: '',
    
    // Contato
    telefone: '',
    telefone_emergencia: '',
    email: '',
    
    // Dados Estrangeiro
    estrangeiro: false,
    data_chegada_brasil: '',
    carteira_modelo_19: '',
    registro_geral_estrangeiro: '',
    naturalizado: false,
    casado_brasileiro: false,
    conjuge_nome: '',
    filhos_brasileiros: '',
    
    // PIS/PASEP
    pis_numero: '',
    pis_data_cadastro: '',
    pis_banco: '',
    pis_agencia: '',
    
    // Dados Bancários
    banco: '',
    banco_codigo: '',
    agencia: '',
    conta: '',
    tipo_conta: '',
    
    // FGTS
    fgts_optante: false,
    fgts_data_opcao: '',
    fgts_banco: '',
    fgts_agencia: '',
    
    // Dados Contratuais
    cargo_id: '',
    cargo_nome: '',
    cbo: '',
    setor: '',
    data_admissao: '',
    data_registro: '',
    tipo_contrato: '',
    salario_inicial: '',
    salario_atual: '',
    salario_hora: '',
    tipo_pagamento: '',
    tarefa: '',
    
    // Horário de Trabalho
    horario_entrada: '',
    horario_almoco_saida: '',
    horario_almoco_retorno: '',
    horario_saida: '',
    descanso_semanal: '',
    
    // Status
    situacao: 'ativo',
    observacoes: ''
  });

  useEffect(() => {
    carregarCargos();
  }, []);

  const carregarCargos = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/rh/cargos`);
      setCargos(response.data);
    } catch (error) {
      console.error('Erro ao carregar cargos:', error);
      toast.error('Erro ao carregar cargos');
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Calcular idade automaticamente
    if (field === 'data_nascimento' && value) {
      const hoje = new Date();
      const nascimento = new Date(value);
      const idade = hoje.getFullYear() - nascimento.getFullYear();
      setFormData(prev => ({ ...prev, idade }));
    }
    
    // Atualizar nome do cargo
    if (field === 'cargo_id' && value) {
      const cargo = cargos.find(c => c.id === value);
      if (cargo) {
        setFormData(prev => ({ ...prev, cargo_nome: cargo.nome }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validações básicas
    if (!formData.nome_completo || !formData.cpf || !formData.data_admissao) {
      toast.error('Preencha os campos obrigatórios: Nome, CPF e Data de Admissão');
      return;
    }
    
    try {
      setLoading(true);
      
      // Converter valores
      const payload = {
        ...formData,
        salario_inicial: parseFloat(formData.salario_inicial) || 0,
        salario_atual: parseFloat(formData.salario_atual) || formData.salario_inicial || 0,
        salario_hora: parseFloat(formData.salario_hora) || null,
        idade: parseInt(formData.idade) || null,
        filhos_brasileiros: parseInt(formData.filhos_brasileiros) || null,
        dependentes: [],
        alteracoes_salariais: [],
        acidentes_trabalho: [],
        contribuicoes_sindicais: []
      };
      
      await axios.post(`${API_URL}/api/rh/funcionarios`, payload);
      toast.success('Funcionário cadastrado com sucesso!');
      navigate('/rh/funcionarios');
    } catch (error) {
      console.error('Erro ao cadastrar funcionário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar funcionário');
    } finally {
      setLoading(false);
    }
  };

  const Section = ({ title, children }) => (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-slate-900 mb-4 pb-2 border-b">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {children}
      </div>
    </div>
  );

  const Field = ({ label, children, required = false, span = false }) => (
    <div className={span ? 'md:col-span-2' : ''}>
      <Label className="text-sm font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {children}
    </div>
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Editar Funcionário</h1>
          <p className="text-slate-600">{formData?.nome_completo}</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/rh/funcionarios')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="pt-6">
            <Tabs defaultValue="basico" className="w-full">
              <TabsList className="grid w-full grid-cols-7 mb-6">
                <TabsTrigger value="basico">Básico</TabsTrigger>
                <TabsTrigger value="documentacao">Documentação</TabsTrigger>
                <TabsTrigger value="fisico">Físico</TabsTrigger>
                <TabsTrigger value="endereco">Endereço</TabsTrigger>
                <TabsTrigger value="bancario">Bancário</TabsTrigger>
                <TabsTrigger value="contratual">Contratual</TabsTrigger>
                <TabsTrigger value="horario">Horário</TabsTrigger>
              </TabsList>

              {/* ABA 1: Dados Básicos */}
              <TabsContent value="basico" className="space-y-4">
                <Section title="Informações Pessoais">
                  <Field label="Nome Completo" required>
                    <Input
                      value={formData?.nome_completo || ''}
                      onChange={(e) => handleChange('nome_completo', e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Matrícula">
                    <Input
                      value={formData?.matricula || ''}
                      onChange={(e) => handleChange('matricula', e.target.value)}
                    />
                  </Field>
                  <Field label="Data de Nascimento" required>
                    <Input
                      type="date"
                      value={formData?.data_nascimento?.split('T')[0] || ''}
                      onChange={(e) => handleChange('data_nascimento', e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Idade">
                    <Input
                      type="number"
                      value={formData?.idade || ''}
                      onChange={(e) => handleChange('idade', e.target.value)}
                      disabled
                    />
                  </Field>
                  <Field label="Local de Nascimento">
                    <Input
                      value={formData?.local_nascimento || ''}
                      onChange={(e) => handleChange('local_nascimento', e.target.value)}
                      placeholder="Cidade - UF"
                    />
                  </Field>
                  <Field label="Nacionalidade">
                    <Input
                      value={formData?.nacionalidade || ''}
                      onChange={(e) => handleChange('nacionalidade', e.target.value)}
                    />
                  </Field>
                  <Field label="Estado Civil">
                    <Select value={formData?.estado_civil || ''} onValueChange={(v) => handleChange('estado_civil', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="solteiro">Solteiro(a)</SelectItem>
                        <SelectItem value="casado">Casado(a)</SelectItem>
                        <SelectItem value="divorciado">Divorciado(a)</SelectItem>
                        <SelectItem value="viuvo">Viúvo(a)</SelectItem>
                        <SelectItem value="uniao_estavel">União Estável</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Nome do Pai">
                    <Input
                      value={formData?.nome_pai || ''}
                      onChange={(e) => handleChange('nome_pai', e.target.value)}
                    />
                  </Field>
                  <Field label="Nome da Mãe" span>
                    <Input
                      value={formData?.nome_mae || ''}
                      onChange={(e) => handleChange('nome_mae', e.target.value)}
                    />
                  </Field>
                </Section>

                <Section title="Contato">
                  <Field label="Telefone" required>
                    <Input
                      value={formData?.telefone || ''}
                      onChange={(e) => handleChange('telefone', e.target.value)}
                      placeholder="(00) 00000-0000"
                    />
                  </Field>
                  <Field label="Telefone Emergência">
                    <Input
                      value={formData?.telefone_emergencia || ''}
                      onChange={(e) => handleChange('telefone_emergencia', e.target.value)}
                      placeholder="(00) 00000-0000"
                    />
                  </Field>
                  <Field label="E-mail" span>
                    <Input
                      type="email"
                      value={formData?.email || ''}
                      onChange={(e) => handleChange('email', e.target.value)}
                    />
                  </Field>
                </Section>
              </TabsContent>

              {/* ABA 2: Documentação */}
              <TabsContent value="documentacao" className="space-y-4">
                <Section title="Documentos">
                  <Field label="CPF" required>
                    <Input
                      value={formData?.cpf || ''}
                      onChange={(e) => handleChange('cpf', e.target.value)}
                      placeholder="000.000.000-00"
                      required
                    />
                  </Field>
                  <Field label="RG">
                    <Input
                      value={formData?.rg || ''}
                      onChange={(e) => handleChange('rg', e.target.value)}
                    />
                  </Field>
                  <Field label="Órgão Emissor RG">
                    <Input
                      value={formData?.rg_orgao_emissor || ''}
                      onChange={(e) => handleChange('rg_orgao_emissor', e.target.value)}
                      placeholder="SSP/SP"
                    />
                  </Field>
                  <Field label="Data Emissão RG">
                    <Input
                      type="date"
                      value={formData?.rg_data_emissao || ''}
                      onChange={(e) => handleChange('rg_data_emissao', e.target.value)}
                    />
                  </Field>
                  <Field label="CTPS">
                    <Input
                      value={formData?.ctps || ''}
                      onChange={(e) => handleChange('ctps', e.target.value)}
                    />
                  </Field>
                  <Field label="Série CTPS">
                    <Input
                      value={formData?.ctps_serie || ''}
                      onChange={(e) => handleChange('ctps_serie', e.target.value)}
                    />
                  </Field>
                  <Field label="UF CTPS">
                    <Input
                      value={formData?.ctps_uf || ''}
                      onChange={(e) => handleChange('ctps_uf', e.target.value)}
                      maxLength={2}
                    />
                  </Field>
                  <Field label="Reservista">
                    <Input
                      value={formData?.reservista || ''}
                      onChange={(e) => handleChange('reservista', e.target.value)}
                    />
                  </Field>
                  <Field label="Categoria Reservista">
                    <Input
                      value={formData?.reservista_categoria || ''}
                      onChange={(e) => handleChange('reservista_categoria', e.target.value)}
                    />
                  </Field>
                  <Field label="Título de Eleitor">
                    <Input
                      value={formData?.titulo_eleitor || ''}
                      onChange={(e) => handleChange('titulo_eleitor', e.target.value)}
                    />
                  </Field>
                  <Field label="Zona">
                    <Input
                      value={formData?.titulo_zona || ''}
                      onChange={(e) => handleChange('titulo_zona', e.target.value)}
                    />
                  </Field>
                  <Field label="Seção">
                    <Input
                      value={formData?.titulo_secao || ''}
                      onChange={(e) => handleChange('titulo_secao', e.target.value)}
                    />
                  </Field>
                </Section>
              </TabsContent>

              {/* ABA 3: Características Físicas */}
              <TabsContent value="fisico" className="space-y-4">
                <Section title="Características Físicas">
                  <Field label="Cor">
                    <Select value={formData?.cor || ''} onValueChange={(v) => handleChange('cor', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="branca">Branca</SelectItem>
                        <SelectItem value="parda">Parda</SelectItem>
                        <SelectItem value="negra">Negra</SelectItem>
                        <SelectItem value="amarela">Amarela</SelectItem>
                        <SelectItem value="indigena">Indígena</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Altura (m)">
                    <Input
                      value={formData?.altura || ''}
                      onChange={(e) => handleChange('altura', e.target.value)}
                      placeholder="1.75"
                    />
                  </Field>
                  <Field label="Peso (kg)">
                    <Input
                      value={formData?.peso || ''}
                      onChange={(e) => handleChange('peso', e.target.value)}
                      placeholder="75"
                    />
                  </Field>
                  <Field label="Cabelos">
                    <Input
                      value={formData?.cabelos || ''}
                      onChange={(e) => handleChange('cabelos', e.target.value)}
                      placeholder="Ex: Castanhos"
                    />
                  </Field>
                  <Field label="Olhos">
                    <Input
                      value={formData?.olhos || ''}
                      onChange={(e) => handleChange('olhos', e.target.value)}
                      placeholder="Ex: Castanhos"
                    />
                  </Field>
                  <Field label="Sinais Particulares" span>
                    <Textarea
                      value={formData?.sinais_particulares || ''}
                      onChange={(e) => handleChange('sinais_particulares', e.target.value)}
                      rows={2}
                    />
                  </Field>
                  <Field label="Possui Deficiência">
                    <Select 
                      value={formData?.possui_deficiencia ? 'sim' : 'nao'} 
                      onValueChange={(v) => handleChange('possui_deficiencia', v === 'sim')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nao">Não</SelectItem>
                        <SelectItem value="sim">Sim</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  {formData.possui_deficiencia && (
                    <Field label="Tipo de Deficiência">
                      <Input
                        value={formData?.tipo_deficiencia || ''}
                        onChange={(e) => handleChange('tipo_deficiencia', e.target.value)}
                      />
                    </Field>
                  )}
                </Section>
              </TabsContent>

              {/* ABA 4: Endereço */}
              <TabsContent value="endereco" className="space-y-4">
                <Section title="Endereço Residencial">
                  <Field label="Endereço Completo" span>
                    <Input
                      value={formData?.endereco_completo || ''}
                      onChange={(e) => handleChange('endereco_completo', e.target.value)}
                      placeholder="Rua, Número, Complemento"
                    />
                  </Field>
                  <Field label="Bairro">
                    <Input
                      value={formData?.bairro || ''}
                      onChange={(e) => handleChange('bairro', e.target.value)}
                    />
                  </Field>
                  <Field label="CEP">
                    <Input
                      value={formData?.cep || ''}
                      onChange={(e) => handleChange('cep', e.target.value)}
                      placeholder="00000-000"
                    />
                  </Field>
                  <Field label="Cidade">
                    <Input
                      value={formData?.cidade || ''}
                      onChange={(e) => handleChange('cidade', e.target.value)}
                    />
                  </Field>
                  <Field label="Estado">
                    <Input
                      value={formData?.estado || ''}
                      onChange={(e) => handleChange('estado', e.target.value)}
                      maxLength={2}
                      placeholder="UF"
                    />
                  </Field>
                </Section>
              </TabsContent>

              {/* ABA 5: Dados Bancários */}
              <TabsContent value="bancario" className="space-y-4">
                <Section title="PIS/PASEP">
                  <Field label="Número PIS">
                    <Input
                      value={formData?.pis_numero || ''}
                      onChange={(e) => handleChange('pis_numero', e.target.value)}
                    />
                  </Field>
                  <Field label="Data Cadastro PIS">
                    <Input
                      type="date"
                      value={formData?.pis_data_cadastro || ''}
                      onChange={(e) => handleChange('pis_data_cadastro', e.target.value)}
                    />
                  </Field>
                  <Field label="Banco PIS">
                    <Input
                      value={formData?.pis_banco || ''}
                      onChange={(e) => handleChange('pis_banco', e.target.value)}
                    />
                  </Field>
                  <Field label="Agência PIS">
                    <Input
                      value={formData?.pis_agencia || ''}
                      onChange={(e) => handleChange('pis_agencia', e.target.value)}
                    />
                  </Field>
                </Section>

                <Section title="Dados Bancários (Pagamento)">
                  <Field label="Banco">
                    <Input
                      value={formData?.banco || ''}
                      onChange={(e) => handleChange('banco', e.target.value)}
                      placeholder="Nome do Banco"
                    />
                  </Field>
                  <Field label="Código do Banco">
                    <Input
                      value={formData?.banco_codigo || ''}
                      onChange={(e) => handleChange('banco_codigo', e.target.value)}
                      placeholder="000"
                    />
                  </Field>
                  <Field label="Agência">
                    <Input
                      value={formData?.agencia || ''}
                      onChange={(e) => handleChange('agencia', e.target.value)}
                    />
                  </Field>
                  <Field label="Conta">
                    <Input
                      value={formData?.conta || ''}
                      onChange={(e) => handleChange('conta', e.target.value)}
                    />
                  </Field>
                  <Field label="Tipo de Conta">
                    <Select value={formData?.tipo_conta || ''} onValueChange={(v) => handleChange('tipo_conta', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="corrente">Corrente</SelectItem>
                        <SelectItem value="poupanca">Poupança</SelectItem>
                        <SelectItem value="salario">Salário</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </Section>

                <Section title="FGTS">
                  <Field label="Optante FGTS">
                    <Select 
                      value={formData?.fgts_optante ? 'sim' : 'nao'} 
                      onValueChange={(v) => handleChange('fgts_optante', v === 'sim')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nao">Não</SelectItem>
                        <SelectItem value="sim">Sim</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  {formData.fgts_optante && (
                    <>
                      <Field label="Data Opção">
                        <Input
                          type="date"
                          value={formData?.fgts_data_opcao || ''}
                          onChange={(e) => handleChange('fgts_data_opcao', e.target.value)}
                        />
                      </Field>
                      <Field label="Banco FGTS">
                        <Input
                          value={formData?.fgts_banco || ''}
                          onChange={(e) => handleChange('fgts_banco', e.target.value)}
                        />
                      </Field>
                      <Field label="Agência FGTS">
                        <Input
                          value={formData?.fgts_agencia || ''}
                          onChange={(e) => handleChange('fgts_agencia', e.target.value)}
                        />
                      </Field>
                    </>
                  )}
                </Section>
              </TabsContent>

              {/* ABA 6: Dados Contratuais */}
              <TabsContent value="contratual" className="space-y-4">
                <Section title="Vínculo Empregatício">
                  <Field label="Data de Admissão" required>
                    <Input
                      type="date"
                      value={formData?.data_admissao?.split('T')[0] || ''}
                      onChange={(e) => handleChange('data_admissao', e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Data de Registro">
                    <Input
                      type="date"
                      value={formData?.data_registro?.split('T')[0] || ''}
                      onChange={(e) => handleChange('data_registro', e.target.value)}
                    />
                  </Field>
                  <Field label="Cargo" required>
                    <Select value={formData?.cargo_id || ''} onValueChange={(v) => handleChange('cargo_id', v)} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o cargo" />
                      </SelectTrigger>
                      <SelectContent>
                        {cargos.map(cargo => (
                          <SelectItem key={cargo.id} value={cargo.id}>
                            {cargo.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="CBO">
                    <Input
                      value={formData?.cbo || ''}
                      onChange={(e) => handleChange('cbo', e.target.value)}
                      placeholder="Código CBO"
                    />
                  </Field>
                  <Field label="Setor/Área">
                    <Input
                      value={formData?.setor || ''}
                      onChange={(e) => handleChange('setor', e.target.value)}
                    />
                  </Field>
                  <Field label="Tipo de Contrato">
                    <Select value={formData?.tipo_contrato || ''} onValueChange={(v) => handleChange('tipo_contrato', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="clt">CLT</SelectItem>
                        <SelectItem value="temporario">Temporário</SelectItem>
                        <SelectItem value="estagio">Estágio</SelectItem>
                        <SelectItem value="aprendiz">Aprendiz</SelectItem>
                        <SelectItem value="pj">PJ</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </Section>

                <Section title="Remuneração">
                  <Field label="Salário Inicial" required>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData?.salario_inicial || ''}
                      onChange={(e) => handleChange('salario_inicial', e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </Field>
                  <Field label="Salário Atual">
                    <Input
                      type="number"
                      step="0.01"
                      value={formData?.salario_atual || ''}
                      onChange={(e) => handleChange('salario_atual', e.target.value)}
                      placeholder="0.00"
                    />
                  </Field>
                  <Field label="Salário Hora">
                    <Input
                      type="number"
                      step="0.01"
                      value={formData?.salario_hora || ''}
                      onChange={(e) => handleChange('salario_hora', e.target.value)}
                      placeholder="0.00"
                    />
                  </Field>
                  <Field label="Tipo de Pagamento">
                    <Select value={formData?.tipo_pagamento || ''} onValueChange={(v) => handleChange('tipo_pagamento', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mensal">Mensal</SelectItem>
                        <SelectItem value="quinzenal">Quinzenal</SelectItem>
                        <SelectItem value="semanal">Semanal</SelectItem>
                        <SelectItem value="por_hora">Por Hora</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Tarefa/Função" span>
                    <Textarea
                      value={formData?.tarefa || ''}
                      onChange={(e) => handleChange('tarefa', e.target.value)}
                      rows={2}
                      placeholder="Descrição das atividades"
                    />
                  </Field>
                </Section>
              </TabsContent>

              {/* ABA 7: Horário */}
              <TabsContent value="horario" className="space-y-4">
                <Section title="Jornada de Trabalho">
                  <Field label="Horário de Entrada">
                    <Input
                      type="time"
                      value={formData?.horario_entrada || ''}
                      onChange={(e) => handleChange('horario_entrada', e.target.value)}
                    />
                  </Field>
                  <Field label="Saída para Almoço">
                    <Input
                      type="time"
                      value={formData?.horario_almoco_saida || ''}
                      onChange={(e) => handleChange('horario_almoco_saida', e.target.value)}
                    />
                  </Field>
                  <Field label="Retorno do Almoço">
                    <Input
                      type="time"
                      value={formData?.horario_almoco_retorno || ''}
                      onChange={(e) => handleChange('horario_almoco_retorno', e.target.value)}
                    />
                  </Field>
                  <Field label="Horário de Saída">
                    <Input
                      type="time"
                      value={formData?.horario_saida || ''}
                      onChange={(e) => handleChange('horario_saida', e.target.value)}
                    />
                  </Field>
                  <Field label="Descanso Semanal" span>
                    <Input
                      value={formData?.descanso_semanal || ''}
                      onChange={(e) => handleChange('descanso_semanal', e.target.value)}
                      placeholder="Ex: Domingo"
                    />
                  </Field>
                </Section>

                <Section title="Observações">
                  <Field label="Observações Gerais" span>
                    <Textarea
                      value={formData?.observacoes || ''}
                      onChange={(e) => handleChange('observacoes', e.target.value)}
                      rows={4}
                      placeholder="Informações adicionais sobre o funcionário"
                    />
                  </Field>
                </Section>
              </TabsContent>
            </Tabs>

            {/* Botões de Ação */}
            <div className="flex justify-end gap-4 mt-8 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/rh/funcionarios')}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={saving}
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};

export default EditarFuncionarioRH;
