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
    c.setFont("Helvetica-Bold", 14)
    titulo = "CONTROLE DE ENTREGA DE EPI e EPC"
    c.drawCentredString(width / 2, y - 1 * cm, titulo)
    
    # Box de dados do cabeçalho
    y -= 2.5 * cm
    
    # Criar tabela para dados do funcionário (layout FO25)
    dados_cabecalho = [
        ["Cargo:", funcionario.get('cargo_nome', '_' * 40)],
        ["Nome:", funcionario.get('nome_completo', '_' * 40)],
        ["Data Admissão:", funcionario.get('data_admissao', '_' * 15), "Data de Demissão:", '_' * 15]
    ]
    
    col_widths_header = [3*cm, 8*cm, 3.5*cm, 3.5*cm]
    table_header = Table(dados_cabecalho, colWidths=col_widths_header)
    table_header.setStyle(TableStyle([
        ('FONT', (0, 0), (0, -1), 'Helvetica-Bold', 10),
        ('FONT', (1, 0), (-1, -1), 'Helvetica', 10),
        ('FONT', (2, 2), (2, 2), 'Helvetica-Bold', 10),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    
    table_header.wrapOn(c, width, height)
    table_header.drawOn(c, margin_left, y - 2 * cm)
    y -= 3 * cm
    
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
    
    # Larguras das colunas conforme FO25
    col_widths_epi = [1.3*cm, 4.2*cm, 1.5*cm, 2.2*cm, 2.2*cm, 2.5*cm, 2.2*cm, 2*cm]
    
    table_epi = Table(dados_tabela, colWidths=col_widths_epi, rowHeights=0.65*cm)
    table_epi.setStyle(TableStyle([
        # Cabeçalho - texto em negrito, centralizado
        ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 7),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('VALIGN', (0, 0), (-1, 0), 'MIDDLE'),
        
        # Corpo da tabela
        ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('ALIGN', (0, 1), (0, -1), 'CENTER'),  # QUANT
        ('ALIGN', (2, 1), (2, -1), 'CENTER'),  # No. CA
        ('ALIGN', (3, 1), (3, -1), 'CENTER'),  # DATA VALIDADE CA
        ('ALIGN', (4, 1), (4, -1), 'CENTER'),  # DATA ENTREGA
        ('ALIGN', (6, 1), (6, -1), 'CENTER'),  # DATA DEVOLUÇÃO
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]))
    
    table_epi.wrapOn(c, width, height)
    table_height = len(dados_tabela) * 0.65 * cm
    table_epi.drawOn(c, margin_left, y - table_height)
    y -= (table_height + 0.5 * cm)
    
    # ==========================================
    # TERMO DE RESPONSABILIDADE - Texto exato do FO25
    # ==========================================
    
    # Criar estilo para parágrafo justificado
    styles = getSampleStyleSheet()
    style_termo = ParagraphStyle(
        'TermoStyle',
        parent=styles['Normal'],
        fontSize=8,
        leading=10,
        alignment=TA_JUSTIFY,
        spaceAfter=6,
        leftIndent=5,
        rightIndent=5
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
    y -= (para_height + 1 * cm)
    
    # Campos de assinatura
    assin_width = 7 * cm
    assin_spacing = 1 * cm
    
    # Linha para assinatura do funcionário
    c.setLineWidth(0.5)
    c.line(margin_left, y, margin_left + assin_width, y)
    c.setFont("Helvetica", 8)
    c.drawString(margin_left, y - 0.4 * cm, "Assinatura do Funcionário")
    
    # Linha para assinatura do responsável
    assin2_x = margin_left + assin_width + assin_spacing
    c.line(assin2_x, y, assin2_x + assin_width, y)
    c.drawString(assin2_x, y - 0.4 * cm, "Assinatura do Responsável")
    
    y -= 1 * cm
    
    # Campo de data
    c.drawString(margin_left, y, "Data: ______ / ______ / __________")
    c.drawString(margin_left + 8 * cm, y, "Local: _________________________________")
    
    # ==========================================
    # RODAPÉ
    # ==========================================
    y_rodape = margin_bottom + 1 * cm
    
    # Linha divisória
    c.setLineWidth(0.5)
    c.line(margin_left, y_rodape + 0.3 * cm, margin_right, y_rodape + 0.3 * cm)
    
    # Texto do rodapé
    c.setFont("Helvetica", 7)
    c.setFillColor(colors.grey)
    c.drawString(margin_left, y_rodape, "Documento obrigatório conforme NR-06 – Equipamentos de Proteção Individual.")
    
    # Código/Protocolo
    codigo = f"{template.get('codigo', 'EPI')}_r{template.get('revisao_atual', '00')}_{datetime.now().strftime('%d%m%y')}"
    c.drawRightString(margin_right, y_rodape, f"Protocolo: {codigo}")
    
    # Número da página
    c.setFont("Helvetica", 7)
    c.drawCentredString(width / 2, margin_bottom, "Página 1 de 1")
    
    c.showPage()
    c.save()
    
    buffer.seek(0)
    return buffer
