"""
Router para gerenciamento de configurações do sistema
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from uuid import uuid4

from dependencies import require_auth
from config import db

router = APIRouter(prefix="/api/configuracoes", tags=["Configurações"])

class ConfiguracaoMapas(BaseModel):
    """Configuração da API do Google Maps"""
    google_maps_api_key: str

class ConfiguracaoMapasResponse(BaseModel):
    """Resposta da configuração de mapas"""
    id: str
    google_maps_api_key_configurada: bool
    updated_at: str

@router.get("/mapas", response_model=ConfiguracaoMapasResponse)
async def obter_config_mapas(user = Depends(require_auth)):
    """Obtém configuração de mapas (apenas verifica se está configurada)"""
    
    config = await db.configuracoes.find_one(
        {"tipo": "mapas"},
        {"_id": 0}
    )
    
    if not config:
        return {
            "id": "",
            "google_maps_api_key_configurada": False,
            "updated_at": ""
        }
    
    return {
        "id": config["id"],
        "google_maps_api_key_configurada": bool(config.get("google_maps_api_key")),
        "updated_at": config["updated_at"]
    }

@router.post("/mapas")
async def salvar_config_mapas(
    config: ConfiguracaoMapas,
    user = Depends(require_auth)
):
    """Salva configuração de mapas"""
    
    # Validar que a chave não está vazia
    if not config.google_maps_api_key or config.google_maps_api_key.strip() == "":
        raise HTTPException(status_code=400, detail="API Key do Google Maps não pode estar vazia")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Verificar se já existe configuração
    config_existente = await db.configuracoes.find_one({"tipo": "mapas"})
    
    if config_existente:
        # Atualizar existente
        await db.configuracoes.update_one(
            {"tipo": "mapas"},
            {"$set": {
                "google_maps_api_key": config.google_maps_api_key,
                "updated_at": now
            }}
        )
        config_id = config_existente.get("id")
    else:
        # Criar novo
        config_id = str(uuid4())
        nova_config = {
            "id": config_id,
            "tipo": "mapas",
            "google_maps_api_key": config.google_maps_api_key,
            "created_at": now,
            "updated_at": now
        }
        await db.configuracoes.insert_one(nova_config)
    
    return {
        "message": "Configuração salva com sucesso",
        "id": config_id
    }

@router.get("/mapas/api-key")
async def obter_api_key_mapas(user = Depends(require_auth)):
    """Obtém a API Key do Google Maps (para uso no frontend)"""
    
    config = await db.configuracoes.find_one(
        {"tipo": "mapas"},
        {"_id": 0}
    )
    
    if not config or not config.get("google_maps_api_key"):
        raise HTTPException(
            status_code=404,
            detail="API Key do Google Maps não configurada. Configure em Configurações."
        )
    
    return {
        "api_key": config["google_maps_api_key"]
    }
