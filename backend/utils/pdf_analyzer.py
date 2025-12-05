"""
Analisador de PDFs para importação de templates
Extrai estrutura, campos e formatação de formulários PDF
"""
import PyPDF2
import re
from typing import Dict, List


def analisar_pdf_formulario(pdf_path: str) -> Dict:
    """
    Analisa um PDF e extrai informações estruturadas
    
    Returns:
        Dict com: codigo, nome, tipo, revisao, header_config, secoes
    """
    try:
        with open(pdf_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            
            # Informações básicas
            num_pages = len(pdf_reader.pages)
            
            # Extrair texto da primeira página
            primeira_pagina = pdf_reader.pages[0].extract_text()
            
            # Analisar cabeçalho e extrair metadados
            analise = extrair_metadados(primeira_pagina)
            
            # Extrair seções e campos
            secoes = extrair_secoes(primeira_pagina, pdf_reader)
            analise['secoes'] = secoes
            
            # Configurações de cabeçalho
            analise['header_config'] = {
                "mostrar_logo": True,
                "titulo_documento": analise.get('tipo', 'FORMULÁRIO'),
                "mostrar_numero": True,
                "mostrar_revisao": True,
                "mostrar_data": True,
                "mostrar_paginacao": True,
                "cor_borda": "#000000",
                "fonte_titulo": "Helvetica-Bold",
                "tamanho_fonte_titulo": 14
            }
            
            return analise
            
    except Exception as e:
        print(f"Erro ao analisar PDF: {e}")
        return {
            'codigo': 'FORM_IMPORT',
            'nome': 'Formulário Importado',
            'tipo': 'Formulário',
            'revisao': '00',
            'header_config': {},
            'secoes': []
        }


def extrair_metadados(texto: str) -> Dict:
    """Extrai metadados do cabeçalho do formulário"""
    metadados = {
        'codigo': None,
        'nome': None,
        'tipo': None,
        'revisao': '00'
    }
    
    # Padrões de regex para extrair informações
    padroes = {
        'codigo': [
            r'Número[:\s]+([A-Z0-9]+)',
            r'Código[:\s]+([A-Z0-9]+)',
            r'N[°º][:\s]+([A-Z0-9]+)',
            r'([A-Z]{2,4}[0-9]{2,4})',  # Padrão IT02, FO06, etc
        ],
        'revisao': [
            r'Revisão[:\s]+([0-9]{2})',
            r'Rev[:\s]+([0-9]{2})',
            r'r([0-9]{1,2})',
        ],
        'tipo': [
            r'(INSTRUÇÃO DE TRABALHO)',
            r'(PROCEDIMENTO)',
            r'(FORMULÁRIO)',
            r'(REGISTRO)',
            r'(MANUAL)',
        ]
    }
    
    # Tentar extrair cada campo
    for campo, patterns in padroes.items():
        for pattern in patterns:
            match = re.search(pattern, texto, re.IGNORECASE)
            if match:
                metadados[campo] = match.group(1).strip()
                break
    
    # Extrair título (geralmente é uma das primeiras linhas em maiúsculas)
    linhas = texto.split('\n')
    for linha in linhas[:15]:
        linha_limpa = linha.strip()
        if len(linha_limpa) > 10 and len(linha_limpa) < 100:
            # Ignorar linhas que parecem ser campos de dados
            if ':' not in linha_limpa and not linha_limpa.startswith('Número'):
                if metadados['nome'] is None:
                    metadados['nome'] = linha_limpa
                    break
    
    # Valores padrão se não encontrados
    if not metadados['codigo']:
        metadados['codigo'] = 'FORM_001'
    if not metadados['nome']:
        metadados['nome'] = 'Formulário Importado'
    if not metadados['tipo']:
        metadados['tipo'] = 'Formulário'
    
    return metadados


def extrair_secoes(texto: str, pdf_reader) -> List[Dict]:
    """
    Extrai seções e campos do formulário
    Tenta identificar blocos de informação estruturados
    """
    secoes = []
    
    # Dividir texto em linhas
    linhas = texto.split('\n')
    
    # Padrões que indicam início de seção
    padroes_secao = [
        r'^[0-9]+\.\s+([A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ\s]+)$',  # 1. DADOS PESSOAIS
        r'^([A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ\s]{10,50})$',  # DADOS PESSOAIS
    ]
    
    secao_atual = None
    campos_atuais = []
    ordem = 0
    
    for i, linha in enumerate(linhas):
        linha_limpa = linha.strip()
        
        # Verificar se é um título de seção
        is_secao = False
        for pattern in padroes_secao:
            match = re.match(pattern, linha_limpa)
            if match:
                # Salvar seção anterior se existir
                if secao_atual:
                    secoes.append({
                        'titulo': secao_atual,
                        'campos': campos_atuais,
                        'ordem': ordem
                    })
                    ordem += 1
                
                # Nova seção
                secao_atual = match.group(1).strip()
                campos_atuais = []
                is_secao = True
                break
        
        # Se não é seção e temos uma seção atual, verificar se é um campo
        if not is_secao and secao_atual and ':' in linha_limpa:
            partes = linha_limpa.split(':', 1)
            if len(partes) == 2:
                label = partes[0].strip()
                valor = partes[1].strip() if partes[1].strip() else ''
                
                # Adicionar campo
                campos_atuais.append({
                    'tipo': 'texto',
                    'label': label,
                    'valor_padrao': valor,
                    'obrigatorio': False,
                    'largura': '50%'  # Padrão: metade da largura
                })
    
    # Salvar última seção
    if secao_atual:
        secoes.append({
            'titulo': secao_atual,
            'campos': campos_atuais,
            'ordem': ordem
        })
    
    # Se não encontrou nenhuma seção, criar uma seção padrão
    if not secoes:
        secoes.append({
            'titulo': 'Informações Gerais',
            'campos': [
                {'tipo': 'texto', 'label': 'Campo 1', 'valor_padrao': '', 'obrigatorio': False, 'largura': '50%'},
                {'tipo': 'texto', 'label': 'Campo 2', 'valor_padrao': '', 'obrigatorio': False, 'largura': '50%'},
            ],
            'ordem': 0
        })
    
    return secoes
