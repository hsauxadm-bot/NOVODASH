"""
Gerador de Formulário de Controle e Entrega de EPI e EPC
Baseado no layout FO25_Controle de entrega de EPI e EPC_r0_100924
Conforme NR-06 - Equipamentos de Proteção Individual
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm, mm
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle, Paragraph
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY, TA_CENTER
from datetime import datetime
import io
import os


def gerar_formulario_epi(funcionario, template, epis_entregues=None):
    """
    Gera formulário de Controle e Entrega de EPI e EPC
    Layout baseado no FO25
    
    Args:
        funcionario: Dados do funcionário
        template: Configurações do template
        epis_entregues: Lista de EPIs já entregues (opcional)
    
    Returns:
        BytesIO: Buffer com o PDF gerado
    """
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    
    # Margens
    margin_left = 20 * mm
    margin_right = width - 20 * mm
    margin_top = height - 20 * mm
    margin_bottom = 20 * mm
    
    # ==========================================
    # CABEÇALHO - Layout FO25
    # ==========================================
    y = margin_top
    
    # Logo (lado esquerdo se disponível)
    logo_size = 3 * cm
    logo_space = 0
    if template.get('logo_url'):
        try:
            logo_path = f"/app/backend{template['logo_url']}"
            if os.path.exists(logo_path):
                c.drawImage(
                    logo_path,
                    margin_left,
                    y - logo_size,
                    width=logo_size,
                    height=logo_size,
                    preserveAspectRatio=True,
                    mask='auto'
                )
                logo_space = logo_size + 1 * cm
        except:
            pass
    
    # Título centralizado - exatamente como no FO25
    c.setFont("Helvetica-Bold", 13)
    titulo = "CONTROLE DE ENTREGA DE EPI e EPC"
    c.drawCentredString(width / 2, y - 1.2 * cm, titulo)
    
    # Box de dados do cabeçalho
    y -= 3 * cm
    
    # Criar tabela para dados do funcionário (layout FO25)
    dados_cabecalho = [
        ["Cargo:", funcionario.get('cargo_nome', '_' * 40)],
        ["Nome:", funcionario.get('nome_completo', '_' * 40)],
        ["Data Admissão:", funcionario.get('data_admissao', '_' * 15), "Data de Demissão:", '_' * 15]
    ]
    
    col_widths_header = [3*cm, 8*cm, 3.5*cm, 3.5*cm]
    table_header = Table(dados_cabecalho, colWidths=col_widths_header, rowHeights=0.8*cm)
    table_header.setStyle(TableStyle([
        ('FONT', (0, 0), (0, -1), 'Helvetica-Bold', 9),
        ('FONT', (1, 0), (-1, -1), 'Helvetica', 9),
        ('FONT', (2, 2), (2, 2), 'Helvetica-Bold', 9),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    
    table_header.wrapOn(c, width, height)
    table_header.drawOn(c, margin_left, y - 2.4 * cm)
    y -= 3.5 * cm
    
    # Removido - dados do funcionário já estão no cabeçalho conforme FO25
    
    # ==========================================
    # TABELA DE EPIs - Layout FO25
    # ==========================================
    
    # Cabeçalho da tabela conforme FO25
    headers = [
        "QUANT.",
        "TIPO DE EPI / EPC",
        "No. CA",
        "DATA VALIDADE CA",
        "DATA ENTREGA",
        "VISTO FUNCIONÁRIO",
        "DATA DEVOLUÇÃO",
        "VISTO EMPRESA"
    ]
    
    # Preparar dados - se houver EPIs entregues, usar, senão criar linhas vazias
    if epis_entregues and len(epis_entregues) > 0:
        dados_epis = [[
            str(epi.get('quantidade', '01')),
            epi.get('nome', '').upper(), 
            epi.get('ca', ''),
            epi.get('data_validade_ca', ''),
            epi.get('data_entrega', ''),
            '',  # Visto funcionário
            '',  # Data devolução
            ''   # Visto empresa
        ] for epi in epis_entregues]
        # Completar até 20 linhas (mais espaço conforme FO25)
        while len(dados_epis) < 20:
            dados_epis.append(['', '', '', '', '', '', '', ''])
    else:
        # 20 linhas vazias para preenchimento manual
        dados_epis = [['', '', '', '', '', '', '', ''] for _ in range(20)]
    
    # Adicionar cabeçalho
    dados_tabela = [headers] + dados_epis
    
    # Larguras das colunas conforme FO25 - ajustadas para não sobrepor
    col_widths_epi = [1.2*cm, 4*cm, 1.5*cm, 2.1*cm, 2.1*cm, 2.3*cm, 2.1*cm, 1.9*cm]
    
    table_epi = Table(dados_tabela, colWidths=col_widths_epi, rowHeights=0.7*cm)
    table_epi.setStyle(TableStyle([
        # Cabeçalho - texto em negrito, centralizado
        ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 6.5),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('VALIGN', (0, 0), (-1, 0), 'MIDDLE'),
        
        # Corpo da tabela
        ('FONT', (0, 1), (-1, -1), 'Helvetica', 7.5),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('ALIGN', (0, 1), (0, -1), 'CENTER'),  # QUANT
        ('ALIGN', (2, 1), (2, -1), 'CENTER'),  # No. CA
        ('ALIGN', (3, 1), (3, -1), 'CENTER'),  # DATA VALIDADE CA
        ('ALIGN', (4, 1), (4, -1), 'CENTER'),  # DATA ENTREGA
        ('ALIGN', (6, 1), (6, -1), 'CENTER'),  # DATA DEVOLUÇÃO
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 2),
        ('RIGHTPADDING', (0, 0), (-1, -1), 2),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('WORDWRAP', (1, 1), (1, -1), True),  # Word wrap para coluna de nome do EPI
    ]))
    
    table_epi.wrapOn(c, width, height)
    table_height = len(dados_tabela) * 0.7 * cm
    table_epi.drawOn(c, margin_left, y - table_height)
    y -= (table_height + 0.8 * cm)
    
    # ==========================================
    # TERMO DE RESPONSABILIDADE - Texto exato do FO25
    # ==========================================
    
    # Verificar se precisa de nova página
    if y < 8 * cm:
        c.showPage()
        y = margin_top
        
        # Repetir cabeçalho simplificado
        c.setFont("Helvetica-Bold", 10)
        c.drawString(margin_left, y, "CONTROLE DE ENTREGA DE EPI e EPC (continuação)")
        y -= 1 * cm
    
    # Criar estilo para parágrafo justificado
    styles = getSampleStyleSheet()
    style_termo = ParagraphStyle(
        'TermoStyle',
        parent=styles['Normal'],
        fontSize=7.5,
        leading=9.5,
        alignment=TA_JUSTIFY,
        spaceAfter=3,
        leftIndent=3,
        rightIndent=3
    )
    
    # Texto exato do FO25
    termo_texto = """
Recebi os equipamentos de proteção individual e/ou coletiva necessários à execução de minhas funções e 
atividades, em horários normais e extraordinários, assim como, as orientações sobre prevenção de acidentes, 
bem como as obrigações que constam nas normas legais e internas desta empresa no tocante à segurança do 
trabalho. Estou ciente portanto que:<br/>
<br/>
- Devo com relação a estes equipamentos: utilizá-lo apenas para a finalidade a que se destinam; 
responsabilizar-me por sua guarda e conservação; comunicar ao empregador qualquer alteração que os 
tomem impróprios para uso;<br/>
<br/>
- Fico obrigado a usar os equipamentos, sob pena de dispensa por justa causa.<br/>
<br/>
Declaro ter pleno conhecimento do teor deste documento e estar perfeitamente de acordo com o mesmo.
    """
    
    # Criar parágrafo com o texto
    para = Paragraph(termo_texto, style_termo)
    para_width = margin_right - margin_left
    para_height = para.wrap(para_width, 10*cm)[1]
    
    # Desenhar parágrafo
    para.drawOn(c, margin_left, y - para_height)
    y -= (para_height + 0.8 * cm)
    
    # Verificar espaço para assinatura
    if y < 3 * cm:
        c.showPage()
        y = margin_top - 2 * cm
    
    # Campos de assinatura conforme FO25
    c.setFont("Helvetica", 8.5)
    c.setFillColor(colors.black)
    
    # Local e Data na mesma linha
    c.drawString(margin_left, y, "Local: __________________________________")
    c.drawString(margin_left + 10.5 * cm, y, "Data: ____/____/________")
    
    y -= 1.8 * cm
    
    # Assinatura
    c.setLineWidth(0.5)
    assin_line_width = 8 * cm
    c.line(margin_left, y, margin_left + assin_line_width, y)
    y -= 0.5 * cm
    c.setFont("Helvetica", 8)
    c.drawString(margin_left, y, "Assinatura:")
    
    # ==========================================
    # RODAPÉ - Código do documento
    # ==========================================
    y_rodape = margin_bottom + 0.5 * cm
    
    # Código/Nome do arquivo conforme FO25
    c.setFont("Helvetica", 7)
    c.setFillColor(colors.black)
    codigo = f"FO25_Controle de entrega de EPI e EPC_r{template.get('revisao_atual', '00')}_{datetime.now().strftime('%d%m%y')}"
    c.drawRightString(margin_right, y_rodape, codigo)
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    return buffer
