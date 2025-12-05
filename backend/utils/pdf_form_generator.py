"""
Gerador de formulários em PDF usando templates do Controle de Formulários
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle, Paragraph
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from datetime import datetime
import io
from utils.pdf_header_generator import PDFHeaderGenerator


def gerar_pdf_com_template(funcionario, template):
    """
    Gera um PDF de funcionário usando um template específico
    
    Args:
        funcionario: Dicionário com dados do funcionário
        template: Dicionário com configurações do template
    
    Returns:
        BytesIO: Buffer com o PDF gerado
    """
    
    # Verificar se é template de EPI/EPC
    codigo = template.get('codigo', '').upper()
    if codigo in ['EPI01', 'FO25'] or 'EPI' in codigo or 'EPC' in codigo:
        from utils.pdf_epi_generator import gerar_formulario_epi
        return gerar_formulario_epi(funcionario, template)
    
    buffer = io.BytesIO()
    
    # Se o template tem conteúdo customizado, usar o gerador customizado
    if template.get('conteudo_secoes') and len(template['conteudo_secoes']) > 0:
        gerar_formulario_customizado(buffer, funcionario, template)
    else:
        # Mapear templates para funções específicas
        geradores = {
            'IT02': gerar_ficha_individual,
            'FO06': gerar_registro_funcionario,
            'default': gerar_formulario_generico
        }
        
        # Escolher gerador baseado no código do template
        gerador = geradores.get(template.get('codigo'), geradores['default'])
        
        # Gerar o PDF
        gerador(buffer, funcionario, template)
    
    buffer.seek(0)
    return buffer


def gerar_ficha_individual(buffer, funcionario, template):
    """Gera a Ficha Individual do Funcionário (IT02)"""
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    
    # Criar gerador de cabeçalho
    header_gen = PDFHeaderGenerator(template)
    
    # Página 1
    content_start_y = header_gen.draw_header(c, 1, 1)
    header_gen.draw_footer(c)
    
    # Posição inicial do conteúdo
    y = content_start_y - 0.5 * cm
    margin_left = 2 * cm
    
    # Estilo de fonte
    c.setFont("Helvetica-Bold", 11)
    
    # Seção 1: Dados Pessoais
    c.drawString(margin_left, y, "1. DADOS PESSOAIS")
    y -= 0.7 * cm
    
    c.setFont("Helvetica", 9)
    dados_pessoais = [
        ["Nome Completo:", funcionario.get('nome_completo', ''), "Matrícula:", funcionario.get('matricula', '')],
        ["CPF:", funcionario.get('cpf', ''), "RG:", funcionario.get('rg', '')],
        ["Data de Nascimento:", funcionario.get('data_nascimento', ''), "Estado Civil:", funcionario.get('estado_civil', '')],
        ["Telefone:", funcionario.get('telefone', ''), "E-mail:", funcionario.get('email', '')],
    ]
    
    # Criar tabela
    col_widths = [3.5*cm, 6*cm, 3*cm, 4.5*cm]
    table = Table(dados_pessoais, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('FONT', (0, 0), (-1, -1), 'Helvetica', 8),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    table.wrapOn(c, width, height)
    table.drawOn(c, margin_left, y - len(dados_pessoais) * 0.8 * cm)
    y -= (len(dados_pessoais) * 0.8 * cm + 1 * cm)
    
    # Seção 2: Endereço
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin_left, y, "2. ENDEREÇO")
    y -= 0.7 * cm
    
    c.setFont("Helvetica", 9)
    dados_endereco = [
        ["Endereço:", funcionario.get('endereco_completo', ''), "", ""],
        ["Bairro:", funcionario.get('bairro', ''), "Cidade:", funcionario.get('cidade', '')],
        ["CEP:", funcionario.get('cep', ''), "Estado:", funcionario.get('estado', '')],
    ]
    
    table = Table(dados_endereco, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('FONT', (0, 0), (-1, -1), 'Helvetica', 8),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('SPAN', (1, 0), (3, 0)),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    table.wrapOn(c, width, height)
    table.drawOn(c, margin_left, y - len(dados_endereco) * 0.8 * cm)
    y -= (len(dados_endereco) * 0.8 * cm + 1 * cm)
    
    # Seção 3: Dados Contratuais
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin_left, y, "3. DADOS CONTRATUAIS")
    y -= 0.7 * cm
    
    c.setFont("Helvetica", 9)
    dados_contratuais = [
        ["Cargo:", funcionario.get('cargo_nome', ''), "Data Admissão:", funcionario.get('data_admissao', '')],
        ["Setor:", funcionario.get('setor', ''), "Salário:", f"R$ {funcionario.get('salario_atual', 0):.2f}"],
        ["Tipo Contrato:", funcionario.get('tipo_contrato', ''), "Situação:", funcionario.get('situacao', '')],
    ]
    
    table = Table(dados_contratuais, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('FONT', (0, 0), (-1, -1), 'Helvetica', 8),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    table.wrapOn(c, width, height)
    table.drawOn(c, margin_left, y - len(dados_contratuais) * 0.8 * cm)
    
    c.showPage()
    c.save()


def gerar_registro_funcionario(buffer, funcionario, template):
    """Gera o Registro de Funcionário (FO06)"""
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    
    # Criar gerador de cabeçalho
    header_gen = PDFHeaderGenerator(template)
    
    # Página 1
    content_start_y = header_gen.draw_header(c, 1, 1)
    header_gen.draw_footer(c)
    
    # Posição inicial do conteúdo
    y = content_start_y - 0.5 * cm
    margin_left = 2 * cm
    
    # Título da seção
    c.setFont("Helvetica-Bold", 12)
    c.drawString(margin_left, y, "REGISTRO DE FUNCIONÁRIO")
    y -= 1 * cm
    
    # Informações básicas
    c.setFont("Helvetica", 10)
    info_basica = [
        f"Nome: {funcionario.get('nome_completo', '')}",
        f"CPF: {funcionario.get('cpf', '')}",
        f"Data de Admissão: {funcionario.get('data_admissao', '')}",
        f"Cargo: {funcionario.get('cargo_nome', '')}",
        f"Setor: {funcionario.get('setor', '')}",
    ]
    
    for info in info_basica:
        c.drawString(margin_left, y, info)
        y -= 0.6 * cm
    
    c.showPage()
    c.save()


def gerar_formulario_customizado(buffer, funcionario, template):
    """Gera um formulário customizado baseado nas seções definidas pelo usuário"""
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    
    # Criar gerador de cabeçalho
    header_gen = PDFHeaderGenerator(template)
    
    # Página 1
    content_start_y = header_gen.draw_header(c, 1, 1)
    header_gen.draw_footer(c)
    
    # Posição inicial do conteúdo
    y = content_start_y - 0.5 * cm
    margin_left = 2 * cm
    
    # Processar cada seção
    secoes = sorted(template.get('conteudo_secoes', []), key=lambda x: x.get('ordem', 0))
    
    for secao in secoes:
        # Título da seção
        c.setFont("Helvetica-Bold", 11)
        c.drawString(margin_left, y, secao.get('titulo', 'Seção'))
        y -= 0.7 * cm
        
        # Preparar dados dos campos
        campos_data = []
        for campo in secao.get('campos', []):
            label = campo.get('label', '')
            
            # Tentar buscar valor do funcionário
            # Mapear labels comuns para campos do funcionário
            label_lower = label.lower()
            valor = ''
            
            if 'nome' in label_lower and 'completo' in label_lower:
                valor = funcionario.get('nome_completo', '')
            elif 'cpf' in label_lower:
                valor = funcionario.get('cpf', '')
            elif 'rg' in label_lower:
                valor = funcionario.get('rg', '')
            elif 'matricula' in label_lower or 'matrícula' in label_lower:
                valor = funcionario.get('matricula', '')
            elif 'telefone' in label_lower:
                valor = funcionario.get('telefone', '')
            elif 'email' in label_lower or 'e-mail' in label_lower:
                valor = funcionario.get('email', '')
            elif 'endereço' in label_lower or 'endereco' in label_lower:
                valor = funcionario.get('endereco_completo', '')
            elif 'cidade' in label_lower:
                valor = funcionario.get('cidade', '')
            elif 'estado' in label_lower:
                valor = funcionario.get('estado', '')
            elif 'cargo' in label_lower:
                valor = funcionario.get('cargo_nome', '')
            elif 'admissão' in label_lower or 'admissao' in label_lower:
                valor = funcionario.get('data_admissao', '')
            elif 'nascimento' in label_lower:
                valor = funcionario.get('data_nascimento', '')
            elif 'salário' in label_lower or 'salario' in label_lower:
                valor = f"R$ {funcionario.get('salario_atual', 0):.2f}"
            elif 'setor' in label_lower:
                valor = funcionario.get('setor', '')
            elif 'situação' in label_lower or 'situacao' in label_lower:
                valor = funcionario.get('situacao', '')
            else:
                valor = campo.get('valor_padrao', '')
            
            campos_data.append([label + ":", str(valor)])
        
        # Criar tabela com os campos (2 colunas)
        if campos_data:
            # Dividir em pares para layout de 2 colunas
            rows = []
            for i in range(0, len(campos_data), 2):
                if i + 1 < len(campos_data):
                    rows.append(campos_data[i] + campos_data[i + 1])
                else:
                    rows.append(campos_data[i] + ['', ''])
            
            col_widths = [3.5*cm, 6*cm, 3*cm, 4.5*cm]
            table = Table(rows, colWidths=col_widths)
            table.setStyle(TableStyle([
                ('FONT', (0, 0), (-1, -1), 'Helvetica', 8),
                ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
                ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('LEFTPADDING', (0, 0), (-1, -1), 5),
                ('RIGHTPADDING', (0, 0), (-1, -1), 5),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            table.wrapOn(c, width, height)
            table.drawOn(c, margin_left, y - len(rows) * 0.8 * cm)
            y -= (len(rows) * 0.8 * cm + 1 * cm)
        
        # Nova página se necessário
        if y < 4 * cm:
            c.showPage()
            content_start_y = header_gen.draw_header(c, 1, 1)
            header_gen.draw_footer(c)
            y = content_start_y - 0.5 * cm
    
    c.showPage()
    c.save()


def gerar_formulario_generico(buffer, funcionario, template):
    """Gera um formulário genérico para templates não mapeados"""
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    
    # Criar gerador de cabeçalho
    header_gen = PDFHeaderGenerator(template)
    
    # Página 1
    content_start_y = header_gen.draw_header(c, 1, 1)
    header_gen.draw_footer(c)
    
    # Posição inicial do conteúdo
    y = content_start_y - 1 * cm
    margin_left = 2 * cm
    
    # Título
    c.setFont("Helvetica-Bold", 14)
    c.drawCentredString(width / 2, y, template.get('nome', 'Formulário'))
    y -= 1.5 * cm
    
    # Dados do funcionário
    c.setFont("Helvetica-Bold", 11)
    c.drawString(margin_left, y, "DADOS DO FUNCIONÁRIO")
    y -= 0.7 * cm
    
    c.setFont("Helvetica", 9)
    
    # Campos principais
    campos = [
        ("Nome Completo", funcionario.get('nome_completo', '')),
        ("CPF", funcionario.get('cpf', '')),
        ("Matrícula", funcionario.get('matricula', '')),
        ("Data de Nascimento", funcionario.get('data_nascimento', '')),
        ("Cargo", funcionario.get('cargo_nome', '')),
        ("Data de Admissão", funcionario.get('data_admissao', '')),
        ("Telefone", funcionario.get('telefone', '')),
        ("E-mail", funcionario.get('email', '')),
        ("Endereço", funcionario.get('endereco_completo', '')),
        ("Cidade/Estado", f"{funcionario.get('cidade', '')} - {funcionario.get('estado', '')}"),
    ]
    
    # Desenhar campos
    for label, valor in campos:
        c.setFont("Helvetica-Bold", 9)
        c.drawString(margin_left, y, f"{label}:")
        c.setFont("Helvetica", 9)
        c.drawString(margin_left + 5 * cm, y, str(valor))
        y -= 0.6 * cm
        
        if y < 3 * cm:
            break
    
    # Observações
    if template.get('descricao'):
        y -= 1 * cm
        c.setFont("Helvetica-Bold", 10)
        c.drawString(margin_left, y, "Observações:")
        y -= 0.5 * cm
        c.setFont("Helvetica", 8)
        
        # Quebrar texto em linhas
        from textwrap import wrap
        lines = wrap(template['descricao'], width=80)
        for line in lines[:5]:  # Limitar a 5 linhas
            c.drawString(margin_left, y, line)
            y -= 0.4 * cm
    
    c.showPage()
    c.save()
