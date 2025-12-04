"""
Gerador de PDF do Registro de Funcionário Completo
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm, mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from io import BytesIO
from datetime import datetime


class RegistroFuncionarioPDF:
    """Gera PDF do Registro de Funcionário (2 páginas)"""
    
    def __init__(self, funcionario_data):
        self.func = funcionario_data
        self.buffer = BytesIO()
        self.width, self.height = A4
        
    def _format_date(self, date_str):
        """Formata data para DD/MM/AAAA"""
        if not date_str:
            return ""
        try:
            if 'T' in date_str or '+' in date_str:
                dt = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
                return dt.strftime('%d/%m/%Y')
            return date_str
        except:
            return date_str
    
    def _create_header(self):
        """Cria cabeçalho do formulário"""
        header_data = [
            [Paragraph('<b>REGISTRO DE FUNCIONÁRIO</b>', ParagraphStyle('title', fontSize=14, alignment=TA_CENTER))]
        ]
        header_table = Table(header_data, colWidths=[self.width - 40*mm])
        header_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 1, colors.black),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('TOPPADDING', (0, 0), (-1, -1), 5),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ]))
        return header_table
    
    def _create_page1(self):
        """Cria página 1 - Dados principais"""
        elements = []
        styles = getSampleStyleSheet()
        
        # Cabeçalho
        elements.append(self._create_header())
        elements.append(Spacer(1, 5*mm))
        
        # Seção: Dados do Empregador
        empregador_data = [
            [Paragraph('<b>DADOS DO EMPREGADOR</b>', styles['Heading3'])],
            ['Razão Social:', 'HS INSTALAÇÕES HIDRÁULICAS E SANITÁRIAS'],
            ['CNPJ:', ''],
            ['Endereço:', ''],
            ['Bairro:', '', 'CEP:', '']
        ]
        emp_table = Table(empregador_data, colWidths=[40*mm, 50*mm, 20*mm, 30*mm])
        emp_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (1, 1), (-1, -1), 'Helvetica', 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
            ('SPAN', (0, 0), (-1, 0)),
            ('SPAN', (1, 1), (-1, 1)),
            ('SPAN', (1, 2), (-1, 2)),
            ('SPAN', (1, 3), (-1, 3)),
        ]))
        elements.append(emp_table)
        elements.append(Spacer(1, 3*mm))
        
        # Seção: Dados do Funcionário
        func_data = [
            [Paragraph('<b>DADOS DO FUNCIONÁRIO</b>', styles['Heading3']), '', '', 'FOTO 3x4'],
            ['Ordem:', '', 'Matrícula:', self.func.get('matricula', '')],
            ['Nome:', self.func.get('nome_completo', ''), '', ''],
            ['Data Nasc.:', self._format_date(self.func.get('data_nascimento', '')), 'Idade:', str(self.func.get('idade', ''))],
            ['Local Nasc.:', self.func.get('local_nascimento', ''), 'Nacion.:', self.func.get('nacionalidade', 'Brasileira')],
            ['Estado Civil:', self.func.get('estado_civil', ''), '', ''],
        ]
        func_table = Table(func_data, colWidths=[30*mm, 40*mm, 25*mm, 35*mm])
        func_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 1), (2, -1), 'Helvetica-Bold', 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('SPAN', (0, 0), (2, 0)),
            ('SPAN', (3, 0), (3, 5)),
            ('SPAN', (1, 2), (3, 2)),
        ]))
        elements.append(func_table)
        elements.append(Spacer(1, 2*mm))
        
        # Documentação
        doc_data = [
            ['RG:', self.func.get('rg', ''), 'Órgão Emissor:', self.func.get('rg_orgao_emissor', '')],
            ['CPF:', self.func.get('cpf', ''), 'CTPS:', self.func.get('ctps', '')],
            ['Série:', self.func.get('ctps_serie', ''), 'Reserv.:', self.func.get('reservista', '')],
            ['Cat.:', self.func.get('reservista_categoria', ''), 'Título Eleitor:', self.func.get('titulo_eleitor', '')],
            ['Zona:', self.func.get('titulo_zona', ''), 'Seção:', self.func.get('titulo_secao', '')]
        ]
        doc_table = Table(doc_data, colWidths=[30*mm, 40*mm, 30*mm, 30*mm])
        doc_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 0), (2, -1), 'Helvetica-Bold', 8),
            ('FONT', (1, 0), (1, -1), 'Helvetica', 8),
            ('FONT', (3, 0), (3, -1), 'Helvetica', 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(doc_table)
        elements.append(Spacer(1, 2*mm))
        
        # Características Físicas
        carac_data = [
            [Paragraph('<b>CARACTERÍSTICAS FÍSICAS</b>', styles['Heading3'])],
            ['Cor:', self.func.get('cor', ''), 'Altura:', self.func.get('altura', '')],
            ['Peso:', self.func.get('peso', ''), 'Cabelos:', self.func.get('cabelos', '')],
            ['Olhos:', self.func.get('olhos', ''), 'Sinais:', self.func.get('sinais_particulares', '')],
            ['Deficiência:', 'Sim' if self.func.get('possui_deficiencia') else 'Não', 'Tipo:', self.func.get('tipo_deficiencia', '')]
        ]
        carac_table = Table(carac_data, colWidths=[30*mm, 30*mm, 30*mm, 40*mm])
        carac_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 1), (2, -1), 'Helvetica-Bold', 8),
            ('SPAN', (0, 0), (-1, 0)),
        ]))
        elements.append(carac_table)
        elements.append(Spacer(1, 2*mm))
        
        # PIS
        pis_data = [
            [Paragraph('<b>PROGRAMA DE INTEGRAÇÃO SOCIAL (PIS)</b>', styles['Heading3'])],
            ['Cadastrado em:', self._format_date(self.func.get('pis_data_cadastro', '')), 'Sob nº:', self.func.get('pis_numero', '')],
            ['Dep. no Banco:', self.func.get('pis_banco', ''), 'Agência:', self.func.get('pis_agencia', '')],
        ]
        pis_table = Table(pis_data, colWidths=[35*mm, 35*mm, 30*mm, 30*mm])
        pis_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 1), (2, -1), 'Helvetica-Bold', 8),
            ('SPAN', (0, 0), (-1, 0)),
        ]))
        elements.append(pis_table)
        elements.append(Spacer(1, 2*mm))
        
        # Dados para Cálculo
        calc_data = [
            [Paragraph('<b>DADOS PARA CÁLCULO</b>', styles['Heading3'])],
            ['Admissão:', self._format_date(self.func.get('data_admissao', '')), 'Registro:', self._format_date(self.func.get('data_registro', ''))],
            ['CBO:', self.func.get('cbo', ''), 'Cargo:', self.func.get('cargo_nome', '')],
            ['Seção:', self.func.get('setor', ''), 'Salário Inicial:', f"R$ {self.func.get('salario_inicial', 0):.2f}"],
            ['Tarefa:', self.func.get('tarefa', ''), 'Tipo Pagto.:', self.func.get('tipo_pagamento', '')]
        ]
        calc_table = Table(calc_data, colWidths=[30*mm, 35*mm, 30*mm, 35*mm])
        calc_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 1), (2, -1), 'Helvetica-Bold', 8),
            ('SPAN', (0, 0), (-1, 0)),
        ]))
        elements.append(calc_table)
        elements.append(Spacer(1, 2*mm))
        
        # FGTS
        fgts_data = [
            [Paragraph('<b>FUNDO DE GARANTIA POR TEMPO DE SERVIÇO</b>', styles['Heading3'])],
            ['Optante?:', 'Sim' if self.func.get('fgts_optante') else 'Não', 'Data Opção:', self._format_date(self.func.get('fgts_data_opcao', ''))],
            ['Banco:', self.func.get('fgts_banco', ''), 'Agência:', self.func.get('fgts_agencia', '')]
        ]
        fgts_table = Table(fgts_data, colWidths=[30*mm, 30*mm, 30*mm, 40*mm])
        fgts_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 1), (2, -1), 'Helvetica-Bold', 8),
            ('SPAN', (0, 0), (-1, 0)),
        ]))
        elements.append(fgts_table)
        elements.append(Spacer(1, 2*mm))
        
        # Horário de Trabalho
        horario_data = [
            [Paragraph('<b>HORÁRIO DE TRABALHO</b>', styles['Heading3'])],
            ['ENTRADA:', self.func.get('horario_entrada', ''), 'REFEIÇÃO:', self.func.get('horario_almoco_saida', '') + ' - ' + self.func.get('horario_almoco_retorno', '')],
            ['SAÍDA:', self.func.get('horario_saida', ''), 'DESCANSO SEMANAL:', self.func.get('descanso_semanal', '')]
        ]
        horario_table = Table(horario_data, colWidths=[30*mm, 35*mm, 30*mm, 35*mm])
        horario_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 10),
            ('FONT', (0, 1), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 1), (2, -1), 'Helvetica-Bold', 8),
            ('SPAN', (0, 0), (-1, 0)),
        ]))
        elements.append(horario_table)
        elements.append(Spacer(1, 3*mm))
        
        # Assinaturas
        assin_data = [
            ['Polegar Direito:', '', '', 'Assinatura do Empregado:'],
            ['', '', '', ''],
            ['', '', '', ''],
            ['Data de Saída:', '', '', '']
        ]
        assin_table = Table(assin_data, colWidths=[35*mm, 25*mm, 35*mm, 35*mm], rowHeights=[8*mm, 8*mm, 8*mm, 8*mm])
        assin_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, -1), 'Helvetica-Bold', 8),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ]))
        elements.append(assin_table)
        
        return elements
    
    def _create_page2(self):
        """Cria página 2 - Histórico e beneficiários"""
        elements = []
        styles = getSampleStyleSheet()
        
        # Cabeçalho
        elements.append(self._create_header())
        elements.append(Spacer(1, 5*mm))
        
        # Dados básicos repetidos
        info_data = [
            ['Nome:', self.func.get('nome_completo', ''), 'CPF:', self.func.get('cpf', '')],
            ['Pai:', self.func.get('nome_pai', ''), 'Mãe:', self.func.get('nome_mae', '')]
        ]
        info_table = Table(info_data, colWidths=[25*mm, 55*mm, 20*mm, 30*mm])
        info_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (0, -1), 'Helvetica-Bold', 8),
            ('FONT', (2, 0), (2, -1), 'Helvetica-Bold', 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(info_table)
        elements.append(Spacer(1, 3*mm))
        
        # Beneficiários/Dependentes
        dep_header = [[Paragraph('<b>BENEFICIÁRIOS / DEPENDENTES</b>', styles['Heading3'])]]
        dep_header_table = Table(dep_header, colWidths=[self.width - 40*mm])
        dep_header_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(dep_header_table)
        
        dep_data = [['Nome', 'Parentesco', 'Data Nascimento']]
        dependentes = self.func.get('dependentes', [])
        if dependentes:
            for dep in dependentes[:5]:  # Máximo 5
                dep_data.append([
                    dep.get('nome', ''),
                    dep.get('parentesco', ''),
                    self._format_date(dep.get('data_nascimento', ''))
                ])
        # Preencher linhas vazias
        while len(dep_data) < 6:
            dep_data.append(['', '', ''])
        
        dep_table = Table(dep_data, colWidths=[60*mm, 40*mm, 30*mm])
        dep_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
            ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(dep_table)
        elements.append(Spacer(1, 3*mm))
        
        # Contribuição Sindical
        sind_header = [[Paragraph('<b>CONTRIBUIÇÃO SINDICAL</b>', styles['Heading3'])]]
        sind_header_table = Table(sind_header, colWidths=[self.width - 40*mm])
        sind_header_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
        ]))
        elements.append(sind_header_table)
        
        sind_data = [['Período', 'Sindicato', 'Valor']]
        contribuicoes = self.func.get('contribuicoes_sindicais', [])
        if contribuicoes:
            for cont in contribuicoes[:3]:
                sind_data.append([
                    cont.get('periodo', ''),
                    cont.get('sindicato', ''),
                    f"R$ {cont.get('valor', 0):.2f}"
                ])
        while len(sind_data) < 4:
            sind_data.append(['', '', ''])
        
        sind_table = Table(sind_data, colWidths=[40*mm, 60*mm, 30*mm])
        sind_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
            ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
        ]))
        elements.append(sind_table)
        elements.append(Spacer(1, 3*mm))
        
        # Acidentes de Trabalho
        acid_header = [[Paragraph('<b>ACIDENTES DE TRABALHO</b>', styles['Heading3'])]]
        acid_header_table = Table(acid_header, colWidths=[self.width - 40*mm])
        acid_header_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
        ]))
        elements.append(acid_header_table)
        
        acid_data = [['Data Afastamento', 'Data Retorno', 'Descrição']]
        acidentes = self.func.get('acidentes_trabalho', [])
        if acidentes:
            for acid in acidentes[:3]:
                acid_data.append([
                    self._format_date(acid.get('data_afastamento', '')),
                    self._format_date(acid.get('data_retorno', '')),
                    acid.get('descricao', '')
                ])
        while len(acid_data) < 4:
            acid_data.append(['', '', ''])
        
        acid_table = Table(acid_data, colWidths=[40*mm, 40*mm, 50*mm])
        acid_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
            ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
        ]))
        elements.append(acid_table)
        elements.append(Spacer(1, 3*mm))
        
        # Alterações de Cargo e Salário
        alt_header = [[Paragraph('<b>ALTERAÇÕES DE CARGO E SALÁRIO</b>', styles['Heading3'])]]
        alt_header_table = Table(alt_header, colWidths=[self.width - 40*mm])
        alt_header_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), colors.lightgrey),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
        ]))
        elements.append(alt_header_table)
        
        alt_data = [['Data', 'Motivo', 'Salário', 'Cargo']]
        alteracoes = self.func.get('alteracoes_salariais', [])
        if alteracoes:
            for alt in alteracoes[:4]:
                alt_data.append([
                    self._format_date(alt.get('data', '')),
                    alt.get('motivo', ''),
                    f"R$ {alt.get('salario', 0):.2f}",
                    alt.get('cargo', '')
                ])
        while len(alt_data) < 5:
            alt_data.append(['', '', '', ''])
        
        alt_table = Table(alt_data, colWidths=[25*mm, 40*mm, 30*mm, 35*mm])
        alt_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
            ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
        ]))
        elements.append(alt_table)
        
        return elements
    
    def generate(self):
        """Gera o PDF completo com 2 páginas"""
        doc = SimpleDocTemplate(
            self.buffer,
            pagesize=A4,
            rightMargin=20*mm,
            leftMargin=20*mm,
            topMargin=15*mm,
            bottomMargin=15*mm
        )
        
        # Construir elementos
        story = []
        
        # Página 1
        story.extend(self._create_page1())
        story.append(PageBreak())
        
        # Página 2
        story.extend(self._create_page2())
        
        # Construir PDF
        doc.build(story)
        
        self.buffer.seek(0)
        return self.buffer


def gerar_registro_funcionario(funcionario_data):
    """Função auxiliar para gerar o PDF"""
    generator = RegistroFuncionarioPDF(funcionario_data)
    return generator.generate()
