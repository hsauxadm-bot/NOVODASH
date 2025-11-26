"""
Gerador de formulários PDF para funcionários
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm, mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.pdfgen import canvas
from io import BytesIO
from datetime import datetime


class FichaFuncionarioPDF:
    """Gera PDF da Ficha Individual do Funcionário (FO06)"""
    
    def __init__(self, funcionario_data):
        self.funcionario = funcionario_data
        self.buffer = BytesIO()
        self.width, self.height = A4
        
    def _draw_checkbox(self, canvas, x, y, size=3*mm, checked=False):
        """Desenha um checkbox"""
        canvas.rect(x, y, size, size)
        if checked:
            canvas.line(x, y, x + size, y + size)
            canvas.line(x + size, y, x, y + size)
    
    def _add_header(self, canvas, doc):
        """Adiciona cabeçalho com logo e título"""
        canvas.saveState()
        
        # Logo (placeholder - você pode adicionar o logo real depois)
        canvas.setFillColor(colors.HexColor('#0066CC'))
        canvas.rect(20*mm, self.height - 25*mm, 15*mm, 15*mm, fill=1)
        canvas.setFillColor(colors.white)
        canvas.setFont('Helvetica-Bold', 12)
        canvas.drawString(22*mm, self.height - 17*mm, 'HS')
        
        # Título
        canvas.setFillColor(colors.black)
        canvas.setFont('Helvetica-Bold', 16)
        title = 'FICHA INDIVIDUAL DO FUNCIONÁRIO'
        title_width = canvas.stringWidth(title, 'Helvetica-Bold', 16)
        canvas.drawString((self.width - title_width) / 2, self.height - 15*mm, title)
        
        # Data
        canvas.setFont('Helvetica', 10)
        data_text = f'Data: {datetime.now().strftime("%d/%m/%Y")}'
        canvas.drawString(self.width - 50*mm, self.height - 15*mm, data_text)
        
        canvas.restoreState()
    
    def _add_footer(self, canvas, doc):
        """Adiciona rodapé"""
        canvas.saveState()
        canvas.setFont('Helvetica', 8)
        canvas.drawString(20*mm, 15*mm, 'FO06_Ficha individual do funcionário_r0_220724')
        canvas.restoreState()
    
    def generate(self):
        """Gera o PDF completo"""
        doc = SimpleDocTemplate(
            self.buffer,
            pagesize=A4,
            rightMargin=20*mm,
            leftMargin=20*mm,
            topMargin=30*mm,
            bottomMargin=20*mm
        )
        
        elements = []
        styles = getSampleStyleSheet()
        
        # Estilo para seções
        section_style = ParagraphStyle(
            'SectionHeader',
            parent=styles['Heading2'],
            fontSize=11,
            textColor=colors.white,
            backColor=colors.grey,
            spaceAfter=6,
            leftIndent=3,
            rightIndent=3
        )
        
        # Seção 1: Identificação do Colaborador
        elements.append(Paragraph('Identificação do Colaborador', section_style))
        elements.append(Spacer(1, 3*mm))
        
        # Nome
        nome_data = [
            ['Nome:', self.funcionario.get('nome_completo', '')]
        ]
        nome_table = Table(nome_data, colWidths=[30*mm, 150*mm])
        nome_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (0, 0), 'Helvetica-Bold', 9),
            ('FONT', (1, 0), (1, 0), 'Helvetica', 9),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(nome_table)
        elements.append(Spacer(1, 2*mm))
        
        # Avaliações (com checkboxes simulados)
        aval_data = [
            ['☐ 1) Avaliação seleção:', '☐ 2) Avaliação periódica:']
        ]
        aval_table = Table(aval_data, colWidths=[90*mm, 90*mm])
        aval_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, -1), 'Helvetica', 9),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(aval_table)
        elements.append(Spacer(1, 2*mm))
        
        # Nome do Cargo
        cargo_nome = self.funcionario.get('dados_contratuais', {}).get('cargo_nome', '')
        cargo_data = [
            ['Nome do Cargo:', cargo_nome]
        ]
        cargo_table = Table(cargo_data, colWidths=[30*mm, 150*mm])
        cargo_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (0, 0), 'Helvetica-Bold', 9),
            ('FONT', (1, 0), (1, 0), 'Helvetica', 9),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(cargo_table)
        elements.append(Spacer(1, 2*mm))
        
        # Avaliação alteração de função e cargos
        aval_func_data = [
            ['☐ 3) Avaliação alteração de função:', 'Cargo a atual:', '', 'Cargo a ocupar:', '']
        ]
        aval_func_table = Table(aval_func_data, colWidths=[60*mm, 25*mm, 30*mm, 30*mm, 35*mm])
        aval_func_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (-1, -1), 'Helvetica', 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        elements.append(aval_func_table)
        elements.append(Spacer(1, 2*mm))
        
        # Data de admissão
        data_admissao = self.funcionario.get('dados_contratuais', {}).get('data_admissao', '')
        if data_admissao:
            try:
                data_admissao = datetime.fromisoformat(data_admissao.replace('Z', '+00:00')).strftime('%d/%m/%Y')
            except:
                pass
        
        admissao_data = [
            ['Data da admissão:', data_admissao]
        ]
        admissao_table = Table(admissao_data, colWidths=[30*mm, 150*mm])
        admissao_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (0, 0), 'Helvetica-Bold', 9),
            ('FONT', (1, 0), (1, 0), 'Helvetica', 9),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(admissao_table)
        elements.append(Spacer(1, 2*mm))
        
        # Cargo ocupado e tempo
        cargo_tempo_data = [
            ['Cargo ocupado:', cargo_nome, 'Tempo no cargo:', '']
        ]
        cargo_tempo_table = Table(cargo_tempo_data, colWidths=[30*mm, 60*mm, 30*mm, 60*mm])
        cargo_tempo_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('FONT', (0, 0), (0, 0), 'Helvetica-Bold', 9),
            ('FONT', (2, 0), (2, 0), 'Helvetica-Bold', 9),
            ('FONT', (1, 0), (1, 0), 'Helvetica', 9),
            ('FONT', (3, 0), (3, 0), 'Helvetica', 9),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(cargo_tempo_table)
        elements.append(Spacer(1, 5*mm))
        
        # Seção 2: Análise de Qualificação
        elements.append(Paragraph('Análise de Qualificação', section_style))
        elements.append(Spacer(1, 3*mm))
        
        # Tabela de qualificação
        qual_data = [
            ['Qualificação', 'Atende', 'Parcial', 'Não\natende', 'Registros\n(evidência de atendimento)'],
            ['Educação', '☐', '☐', '☐', 'Histórico escolar'],
            ['Exp. Profissional', '☐', '☐', '☐', 'Carteira de Trabalho'],
            ['Habilidades', '☐', '☐', '☐', 'Identificado no dia a dia'],
            ['Treinamento', '☐', '☐', '☐', 'Certificado de curso e lista de presença\ndo treinamento da Ultragaz']
        ]
        qual_table = Table(qual_data, colWidths=[40*mm, 15*mm, 15*mm, 15*mm, 95*mm])
        qual_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
            ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
            ('ALIGN', (1, 0), (3, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(qual_table)
        elements.append(Spacer(1, 5*mm))
        
        # Seção 3 e 4: Treinamentos (lado a lado)
        elements.append(Paragraph('Necessidades de Treinamento e Ações / Avaliação de eficácia', section_style))
        elements.append(Spacer(1, 3*mm))
        
        # Tabela de treinamentos
        trein_data = [
            ['Necessidades de Treinamento e Ações\npara adequação ou reciclagem de Competências', 
             'Avaliação de eficácia dos treinamentos e ações\n(responder após um tempo do treinamento realizado)'],
            ['Treinamento BIP/ABINSTRAL', 
             '☐ Assimilou o conteúdo\n☐ Melhorou na qualidade dos trabalhos\n☐ Aplicou os novos conceitos na rotina de trabalho\n☐ Há necessidade de outro treinamento?'],
            ['Treinamento Ultragaz', 
             '☐ Assimilou o conteúdo\n☐ Melhorou na qualidade dos trabalhos\n☐ Aplicou os novos conceitos na rotina de trabalho\n☐ Há necessidade de outro treinamento?'],
            ['', 
             '☐ Assimilou o conteúdo\n☐ Melhorou na qualidade dos trabalhos\n☐ Aplicou os novos conceitos na rotina de trabalho\n☐ Há necessidade de outro treinamento?']
        ]
        trein_table = Table(trein_data, colWidths=[90*mm, 90*mm], rowHeights=[15*mm, 25*mm, 25*mm, 25*mm])
        trein_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
            ('FONT', (0, 1), (-1, -1), 'Helvetica', 7),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(trein_table)
        elements.append(Spacer(1, 5*mm))
        
        # Seção 5: Elaboração e Aprovação
        elements.append(Paragraph('Elaboração / Aprovação', section_style))
        elements.append(Spacer(1, 3*mm))
        
        elab_data = [
            ['Elaboração', 'Aprovação'],
            ['Resp.: ___________________________', 'Resp.: ___________________________']
        ]
        elab_table = Table(elab_data, colWidths=[90*mm, 90*mm])
        elab_table.setStyle(TableStyle([
            ('BOX', (0, 0), (-1, -1), 0.5, colors.black),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.black),
            ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
            ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 9),
            ('FONT', (0, 1), (-1, 1), 'Helvetica', 9),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(elab_table)
        
        # Construir PDF
        doc.build(elements, onFirstPage=self._add_header, onLaterPages=self._add_header)
        
        # Retornar buffer
        self.buffer.seek(0)
        return self.buffer


def gerar_ficha_funcionario(funcionario_data):
    """Função auxiliar para gerar o PDF"""
    generator = FichaFuncionarioPDF(funcionario_data)
    return generator.generate()
