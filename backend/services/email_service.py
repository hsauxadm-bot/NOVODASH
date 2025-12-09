"""
Serviço de envio de emails
Utiliza SMTP para envio de notificações
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from typing import Optional
import logging

logger = logging.getLogger(__name__)

# Configurações de email (usar variáveis de ambiente em produção)
SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
FROM_EMAIL = os.environ.get("FROM_EMAIL", SMTP_USER)
FROM_NAME = os.environ.get("FROM_NAME", "GasTech ERP")


def enviar_email(
    destinatario: str,
    assunto: str,
    corpo_html: str,
    corpo_texto: Optional[str] = None
) -> bool:
    """
    Enviar email usando SMTP
    
    Args:
        destinatario: Email do destinatário
        assunto: Assunto do email
        corpo_html: Corpo do email em HTML
        corpo_texto: Corpo do email em texto simples (opcional)
    
    Returns:
        True se enviado com sucesso, False caso contrário
    """
    
    # Validar se SMTP está configurado
    if not SMTP_USER or not SMTP_PASSWORD:
        logger.warning("SMTP não configurado. Email não será enviado.")
        return False
    
    try:
        # Criar mensagem
        msg = MIMEMultipart('alternative')
        msg['Subject'] = assunto
        msg['From'] = f"{FROM_NAME} <{FROM_EMAIL}>"
        msg['To'] = destinatario
        
        # Adicionar corpo texto
        if corpo_texto:
            part1 = MIMEText(corpo_texto, 'plain')
            msg.attach(part1)
        
        # Adicionar corpo HTML
        part2 = MIMEText(corpo_html, 'html')
        msg.attach(part2)
        
        # Conectar e enviar
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.send_message(msg)
        
        logger.info(f"Email enviado com sucesso para {destinatario}")
        return True
        
    except Exception as e:
        logger.error(f"Erro ao enviar email: {str(e)}")
        return False


def enviar_notificacao_nova_os(
    email_equipe: str,
    numero_os: str,
    tipo_servico: str,
    cliente_nome: str,
    prazo_final: str,
    descricao: str = ""
):
    """Enviar email de notificação de nova OS"""
    
    assunto = f"Nova OS atribuída: {numero_os}"
    
    corpo_html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background-color: #1e40af; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }}
            .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }}
            .os-info {{ background-color: white; padding: 20px; border-radius: 5px; margin: 20px 0; }}
            .os-info h3 {{ margin-top: 0; color: #1e40af; }}
            .info-row {{ margin: 10px 0; }}
            .label {{ font-weight: bold; color: #6b7280; }}
            .value {{ color: #111827; }}
            .button {{ display: inline-block; background-color: #1e40af; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; margin-top: 20px; }}
            .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🔔 Nova Ordem de Serviço</h1>
            </div>
            <div class="content">
                <p>Olá,</p>
                <p>Uma nova ordem de serviço foi atribuída à sua equipe:</p>
                
                <div class="os-info">
                    <h3>{numero_os}</h3>
                    <div class="info-row">
                        <span class="label">Tipo:</span>
                        <span class="value">{tipo_servico}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Cliente:</span>
                        <span class="value">{cliente_nome}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Prazo Final:</span>
                        <span class="value">{prazo_final}</span>
                    </div>
                    {f'<div class="info-row"><span class="label">Descrição:</span><br><span class="value">{descricao}</span></div>' if descricao else ''}
                </div>
                
                <p>Acesse o sistema para mais detalhes e iniciar o atendimento.</p>
                
                <div class="footer">
                    <p>GasTech ERP - Sistema de Gestão Empresarial</p>
                    <p>Este é um email automático, não responda.</p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    corpo_texto = f"""
    Nova Ordem de Serviço Atribuída
    
    OS: {numero_os}
    Tipo: {tipo_servico}
    Cliente: {cliente_nome}
    Prazo: {prazo_final}
    {f'Descrição: {descricao}' if descricao else ''}
    
    Acesse o sistema para mais detalhes.
    
    GasTech ERP
    """
    
    return enviar_email(email_equipe, assunto, corpo_html, corpo_texto)


def enviar_notificacao_os_iniciada(
    emails_gestores: list,
    numero_os: str,
    equipe_nome: str,
    cliente_nome: str
):
    """Enviar email de notificação quando OS é iniciada"""
    
    assunto = f"OS {numero_os} - Atendimento Iniciado"
    
    corpo_html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background-color: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }}
            .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }}
            .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>▶️ Atendimento Iniciado</h1>
            </div>
            <div class="content">
                <p>A equipe <strong>{equipe_nome}</strong> iniciou o atendimento da OS <strong>{numero_os}</strong>.</p>
                <p><strong>Cliente:</strong> {cliente_nome}</p>
                <div class="footer">
                    <p>GasTech ERP - Sistema de Gestão Empresarial</p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    # Enviar para todos os gestores
    for email in emails_gestores:
        enviar_email(email, assunto, corpo_html)


def enviar_notificacao_os_finalizada(
    emails_gestores: list,
    numero_os: str,
    equipe_nome: str,
    cliente_nome: str
):
    """Enviar email de notificação quando OS é finalizada"""
    
    assunto = f"OS {numero_os} - Finalizada"
    
    corpo_html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background-color: #16a34a; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }}
            .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }}
            .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 20px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>✅ OS Finalizada</h1>
            </div>
            <div class="content">
                <p>A equipe <strong>{equipe_nome}</strong> finalizou a OS <strong>{numero_os}</strong>.</p>
                <p><strong>Cliente:</strong> {cliente_nome}</p>
                <p>Acesse o sistema para visualizar os detalhes e foto de comprovação.</p>
                <div class="footer">
                    <p>GasTech ERP - Sistema de Gestão Empresarial</p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    # Enviar para todos os gestores
    for email in emails_gestores:
        enviar_email(email, assunto, corpo_html)
