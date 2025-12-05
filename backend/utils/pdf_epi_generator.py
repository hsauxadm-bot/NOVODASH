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
    
    # ==========================================
    # DADOS DO FUNCIONÁRIO
    # ==========================================
    y -= 0.8 * cm
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin_left, y, "DADOS DO FUNCIONÁRIO")
    
    y -= 0.6 * cm
    c.setFont("Helvetica", 9)
    
    # Criar tabela com dados do funcionário
    dados_func = [
        ["Nome do Funcionário:", funcionario.get('nome_completo', ''), "Matrícula:", funcionario.get('matricula', '')],
        ["Função / Cargo:", funcionario.get('cargo_nome', ''), "CPF:", funcionario.get('cpf', '')],
        ["Setor / Equipe:", funcionario.get('setor', ''), "Data Admissão:", funcionario.get('data_admissao', '')],
    ]
    
    col_widths = [4*cm, 7*cm, 3*cm, 4*cm]
    table = Table(dados_func, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('FONT', (0, 0), (-1, -1), 'Helvetica', 9),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('BACKGROUND', (0, 0), (0, -1), colors.Color(0.95, 0.95, 0.95)),
        ('BACKGROUND', (2, 0), (2, -1), colors.Color(0.95, 0.95, 0.95)),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    
    table.wrapOn(c, width, height)
    table.drawOn(c, margin_left, y - len(dados_func) * 0.8 * cm)
    y -= (len(dados_func) * 0.8 * cm + 1 * cm)
    
    # ==========================================
    # TABELA DE EPIs ENTREGUES
    # ==========================================
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin_left, y, "EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL ENTREGUES")
    
    y -= 0.6 * cm
    
    # Cabeçalho da tabela
    headers = [
        "Cód/Ref",
        "Nome do EPI",
        "Qtd",
        "CA",
        "Data Entrega",
        "Assin. Resp.",
        "Assin. Func."
    ]
    
    # Preparar dados - se houver EPIs entregues, usar, senão criar linhas vazias
    if epis_entregues and len(epis_entregues) > 0:
        dados_epis = [[epi.get('codigo', ''), 
                       epi.get('nome', ''), 
                       str(epi.get('quantidade', '')),
                       epi.get('ca', ''),
                       epi.get('data_entrega', ''),
                       '',
                       ''] for epi in epis_entregues]
        # Completar até 15 linhas
        while len(dados_epis) < 15:
            dados_epis.append(['', '', '', '', '', '', ''])
    else:
        # 15 linhas vazias para preenchimento manual
        dados_epis = [['', '', '', '', '', '', ''] for _ in range(15)]
    
    # Adicionar cabeçalho
    dados_tabela = [headers] + dados_epis
    
    # Larguras das colunas
    col_widths_epi = [1.5*cm, 5*cm, 1*cm, 2*cm, 2.5*cm, 2.5*cm, 2.5*cm]
    
    table_epi = Table(dados_tabela, colWidths=col_widths_epi, rowHeights=0.7*cm)
    table_epi.setStyle(TableStyle([
        # Cabeçalho
        ('FONT', (0, 0), (-1, 0), 'Helvetica-Bold', 8),
        ('BACKGROUND', (0, 0), (-1, 0), colors.Color(0.2, 0.3, 0.5)),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('VALIGN', (0, 0), (-1, 0), 'MIDDLE'),
        
        # Corpo da tabela
        ('FONT', (0, 1), (-1, -1), 'Helvetica', 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ALIGN', (2, 1), (2, -1), 'CENTER'),  # Quantidade
        ('ALIGN', (4, 1), (4, -1), 'CENTER'),  # Data
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
        
        # Zebra striping
        *[('BACKGROUND', (0, i), (-1, i), colors.Color(0.97, 0.97, 0.97)) 
          for i in range(2, len(dados_tabela), 2)]
    ]))
    
    table_epi.wrapOn(c, width, height)
    table_height = len(dados_tabela) * 0.7 * cm
    table_epi.drawOn(c, margin_left, y - table_height)
    y -= (table_height + 0.8 * cm)
    
    # ==========================================
    # TERMO DE RESPONSABILIDADE
    # ==========================================
    c.setFont("Helvetica-Bold", 10)
    c.drawString(margin_left, y, "TERMO DE RESPONSABILIDADE")
    
    y -= 0.5 * cm
    c.setFont("Helvetica", 8)
    
    # Texto do termo (justificado)
    termo_texto = (
        "Declaro ter recebido os EPIs listados acima, em perfeito estado de conservação e funcionamento. "
        "Comprometo-me a utilizá-los corretamente durante toda a jornada de trabalho, bem como solicitar "
        "substituição em caso de perda, dano ou necessidade de manutenção. Reconheço que o não uso dos EPIs "
        "constitui falta grave e pode acarretar medidas disciplinares conforme normas de segurança da empresa."
    )
    
    # Quebrar texto em linhas
    from textwrap import wrap
    linhas_termo = wrap(termo_texto, width=110)
    for linha in linhas_termo:
        c.drawString(margin_left + 0.3 * cm, y, linha)
        y -= 0.4 * cm
    
    y -= 0.8 * cm
    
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
