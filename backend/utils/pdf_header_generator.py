"""
Gerador de cabeçalho padronizado para PDFs
Baseado no template IT02_Controle de registros
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import Table, TableStyle
from reportlab.pdfgen import canvas
from datetime import datetime
import os

class PDFHeaderGenerator:
    """Classe para gerar cabeçalhos padronizados em PDFs"""
    
    def __init__(self, template_config=None):
        """
        Inicializa o gerador com configuração do template
        
        Args:
            template_config: Dicionário com configurações do template
        """
        self.config = template_config or self._default_config()
    
    @staticmethod
    def _default_config():
        """Configuração padrão do cabeçalho"""
        return {
            "codigo": "DOC001",
            "nome": "Documento",
            "tipo": "INSTRUÇÃO DE TRABALHO",
            "revisao_atual": "00",
            "logo_url": None,
            "header_config": {
                "mostrar_logo": True,
                "titulo_documento": "INSTRUÇÃO DE TRABALHO",
                "mostrar_numero": True,
                "mostrar_revisao": True,
                "mostrar_data": True,
                "mostrar_paginacao": True,
                "cor_borda": "#000000",
                "fonte_titulo": "Helvetica-Bold",
                "tamanho_fonte_titulo": 14
            }
        }
    
    def draw_header(self, canvas_obj, page_number, total_pages):
        """
        Desenha o cabeçalho padronizado no canvas
        
        Args:
            canvas_obj: Objeto canvas do ReportLab
            page_number: Número da página atual
            total_pages: Total de páginas do documento
        """
        width, height = A4
        
        # Configurações
        config = self.config.get("header_config", {})
        
        # Posições
        margin_left = 1.5 * cm
        margin_right = width - 1.5 * cm
        top_y = height - 2 * cm
        
        # Linha 1: Logo | Título | Informações de Controle
        # =====================================================
        
        # Logo (esquerda)
        logo_width = 3 * cm
        if config.get("mostrar_logo", True) and self.config.get("logo_url"):
            logo_path = f"/app/backend{self.config['logo_url']}"
            if os.path.exists(logo_path):
                try:
                    canvas_obj.drawImage(
                        logo_path,
                        margin_left,
                        top_y - 2 * cm,
                        width=logo_width,
                        height=2 * cm,
                        preserveAspectRatio=True,
                        mask='auto'
                    )
                except:
                    pass  # Se falhar, continua sem logo
        
        # Título do Documento (centro)
        titulo_documento = config.get("titulo_documento", "INSTRUÇÃO DE TRABALHO")
        canvas_obj.setFont(config.get("fonte_titulo", "Helvetica-Bold"), 
                          config.get("tamanho_fonte_titulo", 14))
        titulo_x = width / 2
        canvas_obj.drawCentredString(titulo_x, top_y - 0.7 * cm, titulo_documento)
        
        # Informações de Controle (direita)
        info_x = margin_right - 4 * cm
        info_y = top_y
        canvas_obj.setFont("Helvetica", 9)
        
        if config.get("mostrar_numero", True):
            canvas_obj.drawString(info_x, info_y, f"Número: {self.config.get('codigo', 'N/A')}")
            info_y -= 0.4 * cm
        
        if config.get("mostrar_revisao", True):
            canvas_obj.drawString(info_x, info_y, f"Revisão: {self.config.get('revisao_atual', '00')}")
            info_y -= 0.4 * cm
        
        if config.get("mostrar_data", True):
            data_hoje = datetime.now().strftime("%d/%m/%Y")
            canvas_obj.drawString(info_x, info_y, f"Data: {data_hoje}")
            info_y -= 0.4 * cm
        
        if config.get("mostrar_paginacao", True):
            canvas_obj.drawString(info_x, info_y, f"Página: {page_number} de {total_pages}")
        
        # Linha horizontal separadora
        canvas_obj.setStrokeColor(colors.HexColor(config.get("cor_borda", "#000000")))
        canvas_obj.setLineWidth(1)
        canvas_obj.line(margin_left, top_y - 2.2 * cm, margin_right, top_y - 2.2 * cm)
        
        # Linha 2: Título Específico do Formulário
        # ==========================================
        canvas_obj.setFont("Helvetica-Bold", 12)
        canvas_obj.drawCentredString(
            width / 2,
            top_y - 2.8 * cm,
            self.config.get("nome", "Documento")
        )
        
        # Linha horizontal inferior
        canvas_obj.line(margin_left, top_y - 3.2 * cm, margin_right, top_y - 3.2 * cm)
        
        return top_y - 3.5 * cm  # Retorna a posição Y onde o conteúdo deve começar
    
    def draw_footer(self, canvas_obj):
        """
        Desenha o rodapé com código do documento
        
        Args:
            canvas_obj: Objeto canvas do ReportLab
        """
        width, height = A4
        
        # Código do documento no rodapé (inferior direito)
        data_hoje = datetime.now().strftime("%d%m%y")
        codigo_arquivo = f"{self.config.get('codigo', 'DOC')}_{self.config.get('nome', 'documento').replace(' ', '_')}_r{self.config.get('revisao_atual', '00')}_{data_hoje}"
        
        canvas_obj.setFont("Helvetica", 7)
        canvas_obj.setFillColor(colors.grey)
        canvas_obj.drawRightString(
            A4[0] - 1.5 * cm,
            1 * cm,
            codigo_arquivo
        )


def create_pdf_with_standard_header(
    filename,
    template_codigo,
    content_generator_func,
    db_connection=None
):
    """
    Cria um PDF com cabeçalho padronizado
    
    Args:
        filename: Nome do arquivo PDF a ser gerado
        template_codigo: Código do template de formulário
        content_generator_func: Função que gera o conteúdo do PDF
        db_connection: Conexão com o banco de dados
    
    Returns:
        Caminho do arquivo gerado
    """
    # Buscar configuração do template no banco
    # (implementar busca no banco quando necessário)
    
    # Por enquanto, usa configuração padrão
    template_config = PDFHeaderGenerator._default_config()
    template_config["codigo"] = template_codigo
    
    # Criar gerador de cabeçalho
    header_gen = PDFHeaderGenerator(template_config)
    
    # Gerar o PDF
    c = canvas.Canvas(filename, pagesize=A4)
    
    # Gerar conteúdo e obter número total de páginas
    # (A lógica real depende de como content_generator_func funciona)
    total_pages = 1
    
    # Desenhar cabeçalho e rodapé
    content_start_y = header_gen.draw_header(c, 1, total_pages)
    header_gen.draw_footer(c)
    
    # Chamar função geradora de conteúdo
    if content_generator_func:
        content_generator_func(c, content_start_y)
    
    c.save()
    return filename


async def get_template_config(codigo: str, db):
    """
    Busca a configuração do template no banco de dados
    
    Args:
        codigo: Código do template
        db: Conexão com MongoDB
    
    Returns:
        Dicionário com configuração do template ou None
    """
    template = await db.templates_formularios.find_one(
        {"codigo": codigo, "status": "ativo"},
        {"_id": 0}
    )
    return template
