import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { FileText, Printer, Download } from 'lucide-react';
import { Badge } from './ui/badge';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const FichaFuncionarioModal = ({ funcionario, open, onClose }) => {
  if (!funcionario) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const handleDownloadPDF = () => {
    const url = `${API_URL}/api/rh/funcionarios/${funcionario.id}/registro`;
    window.open(url, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  const Section = ({ title, children }) => (
    <div className="mb-6">
      <h3 className="text-lg font-bold bg-slate-200 px-3 py-2 mb-3 rounded">{title}</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 px-3">
        {children}
      </div>
    </div>
  );

  const Field = ({ label, value, span = false }) => (
    <div className={span ? 'col-span-2 md:col-span-3' : ''}>
      <label className="text-sm font-semibold text-slate-600">{label}:</label>
      <p className="text-slate-900">{value || '-'}</p>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl">Registro de Funcionário</DialogTitle>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handlePrint}
                className="flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Imprimir
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadPDF}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
              >
                <Download className="w-4 h-4" />
                Baixar PDF
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-4 space-y-6">
          {/* Foto e Dados Básicos */}
          <div className="flex gap-6 items-start">
            <div className="w-32 h-40 bg-slate-200 flex items-center justify-center rounded border-2 border-slate-300">
              {funcionario.foto_url ? (
                <img src={funcionario.foto_url} alt="Foto" className="w-full h-full object-cover" />
              ) : (
                <span className="text-slate-400 text-sm text-center">Foto<br/>3x4</span>
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">{funcionario.nome_completo}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <span className="text-sm text-slate-600">Matrícula:</span>
                  <p className="font-semibold">{funcionario.matricula || '-'}</p>
                </div>
                <div>
                  <span className="text-sm text-slate-600">CPF:</span>
                  <p className="font-semibold">{funcionario.cpf}</p>
                </div>
                <div>
                  <span className="text-sm text-slate-600">Situação:</span>
                  <Badge className={funcionario.situacao === 'ativo' ? 'bg-green-500' : 'bg-red-500'}>
                    {funcionario.situacao}
                  </Badge>
                </div>
                <div>
                  <span className="text-sm text-slate-600">Cargo:</span>
                  <p className="font-semibold">{funcionario.cargo_nome || '-'}</p>
                </div>
              </div>
            </div>
          </div>

          <hr className="border-slate-300" />

          {/* Dados Pessoais */}
          <Section title="DADOS PESSOAIS">
            <Field label="Data de Nascimento" value={formatDate(funcionario.data_nascimento)} />
            <Field label="Idade" value={funcionario.idade} />
            <Field label="Local de Nascimento" value={funcionario.local_nascimento} />
            <Field label="Nacionalidade" value={funcionario.nacionalidade} />
            <Field label="Estado Civil" value={funcionario.estado_civil} />
            <Field label="Nome do Pai" value={funcionario.nome_pai} />
            <Field label="Nome da Mãe" value={funcionario.nome_mae} span />
          </Section>

          {/* Documentação */}
          <Section title="DOCUMENTAÇÃO">
            <Field label="RG" value={funcionario.rg} />
            <Field label="Órgão Emissor" value={funcionario.rg_orgao_emissor} />
            <Field label="Data Emissão RG" value={formatDate(funcionario.rg_data_emissao)} />
            <Field label="CTPS" value={funcionario.ctps} />
            <Field label="Série CTPS" value={funcionario.ctps_serie} />
            <Field label="UF CTPS" value={funcionario.ctps_uf} />
            <Field label="Reservista" value={funcionario.reservista} />
            <Field label="Categoria Reservista" value={funcionario.reservista_categoria} />
            <Field label="Título de Eleitor" value={funcionario.titulo_eleitor} />
            <Field label="Zona" value={funcionario.titulo_zona} />
            <Field label="Seção" value={funcionario.titulo_secao} />
          </Section>

          {/* Características Físicas */}
          <Section title="CARACTERÍSTICAS FÍSICAS">
            <Field label="Cor" value={funcionario.cor} />
            <Field label="Altura" value={funcionario.altura} />
            <Field label="Peso" value={funcionario.peso} />
            <Field label="Cabelos" value={funcionario.cabelos} />
            <Field label="Olhos" value={funcionario.olhos} />
            <Field label="Sinais Particulares" value={funcionario.sinais_particulares} span />
            <Field label="Possui Deficiência" value={funcionario.possui_deficiencia ? 'Sim' : 'Não'} />
            <Field label="Tipo de Deficiência" value={funcionario.tipo_deficiencia} span />
          </Section>

          {/* Endereço */}
          <Section title="ENDEREÇO">
            <Field label="Endereço Completo" value={funcionario.endereco_completo} span />
            <Field label="Bairro" value={funcionario.bairro} />
            <Field label="Cidade" value={funcionario.cidade} />
            <Field label="Estado" value={funcionario.estado} />
            <Field label="CEP" value={funcionario.cep} />
          </Section>

          {/* Contato */}
          <Section title="CONTATO">
            <Field label="Telefone" value={funcionario.telefone} />
            <Field label="Telefone Emergência" value={funcionario.telefone_emergencia} />
            <Field label="E-mail" value={funcionario.email} span />
          </Section>

          {/* PIS/PASEP */}
          <Section title="PIS/PASEP">
            <Field label="Número PIS" value={funcionario.pis_numero} />
            <Field label="Data Cadastro" value={formatDate(funcionario.pis_data_cadastro)} />
            <Field label="Banco" value={funcionario.pis_banco} />
            <Field label="Agência" value={funcionario.pis_agencia} />
          </Section>

          {/* Dados Bancários */}
          <Section title="DADOS BANCÁRIOS">
            <Field label="Banco" value={funcionario.banco} />
            <Field label="Código Banco" value={funcionario.banco_codigo} />
            <Field label="Agência" value={funcionario.agencia} />
            <Field label="Conta" value={funcionario.conta} />
            <Field label="Tipo de Conta" value={funcionario.tipo_conta} />
          </Section>

          {/* FGTS */}
          <Section title="FUNDO DE GARANTIA (FGTS)">
            <Field label="Optante" value={funcionario.fgts_optante ? 'Sim' : 'Não'} />
            <Field label="Data de Opção" value={formatDate(funcionario.fgts_data_opcao)} />
            <Field label="Banco Depósito" value={funcionario.fgts_banco} />
            <Field label="Agência" value={funcionario.fgts_agencia} />
          </Section>

          {/* Dados Contratuais */}
          <Section title="DADOS CONTRATUAIS">
            <Field label="Data Admissão" value={formatDate(funcionario.data_admissao)} />
            <Field label="Data Registro" value={formatDate(funcionario.data_registro)} />
            <Field label="CBO" value={funcionario.cbo} />
            <Field label="Cargo" value={funcionario.cargo_nome} />
            <Field label="Setor" value={funcionario.setor} />
            <Field label="Tipo Contrato" value={funcionario.tipo_contrato} />
            <Field label="Salário Inicial" value={`R$ ${(funcionario.salario_inicial || 0).toFixed(2)}`} />
            <Field label="Salário Atual" value={`R$ ${(funcionario.salario_atual || 0).toFixed(2)}`} />
            <Field label="Tipo Pagamento" value={funcionario.tipo_pagamento} />
            <Field label="Tarefa" value={funcionario.tarefa} span />
          </Section>

          {/* Horário de Trabalho */}
          <Section title="HORÁRIO DE TRABALHO">
            <Field label="Entrada" value={funcionario.horario_entrada} />
            <Field label="Saída Almoço" value={funcionario.horario_almoco_saida} />
            <Field label="Retorno Almoço" value={funcionario.horario_almoco_retorno} />
            <Field label="Saída" value={funcionario.horario_saida} />
            <Field label="Descanso Semanal" value={funcionario.descanso_semanal} span />
          </Section>

          {/* Dependentes */}
          {funcionario.dependentes && funcionario.dependentes.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-bold bg-slate-200 px-3 py-2 mb-3 rounded">DEPENDENTES</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-2 text-left text-sm font-semibold">Nome</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold">Parentesco</th>
                      <th className="px-4 py-2 text-left text-sm font-semibold">Data Nascimento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {funcionario.dependentes.map((dep, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2">{dep.nome}</td>
                        <td className="px-4 py-2">{dep.parentesco}</td>
                        <td className="px-4 py-2">{formatDate(dep.data_nascimento)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Observações */}
          {funcionario.observacoes && (
            <Section title="OBSERVAÇÕES">
              <Field label="Observações" value={funcionario.observacoes} span />
            </Section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FichaFuncionarioModal;
