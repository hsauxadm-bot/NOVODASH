"""
Router de gestão de frota
"""
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import Optional
from datetime import datetime, timezone

from config import db
from models.frota import (
    Veiculo, Oficina, Abastecimento, Viagem, ManutencaoVeiculo, Multa
)
from models.auth import User
from models.base import UserRole
from dependencies import require_auth, require_role

router = APIRouter(prefix="", tags=["frota"])


# ========== VEÍCULOS ==========
@router.get("/veiculos")
async def listar_veiculos(user: User = Depends(require_auth)):
    """Listar todos os veículos"""
    veiculos = await db.veiculos.find({}, {"_id": 0}).to_list(1000)
    return veiculos


@router.post("/veiculos")
async def criar_veiculo(
    veiculo: Veiculo, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Cadastrar novo veículo"""
    # Verificar se placa já existe
    existente = await db.veiculos.find_one({"placa": veiculo.placa}, {"_id": 0})
    if existente:
        raise HTTPException(status_code=400, detail="Placa já cadastrada")
    
    veiculo_dict = veiculo.model_dump()
    veiculo_dict['km_atual'] = veiculo.km_inicial
    veiculo_dict['km_ultima_troca_oleo'] = veiculo.km_inicial
    veiculo_dict['km_proxima_troca_oleo'] = veiculo.km_inicial + veiculo.km_troca_oleo
    veiculo_dict['created_at'] = veiculo_dict['created_at'].isoformat()
    veiculo_dict['updated_at'] = veiculo_dict['updated_at'].isoformat()
    
    await db.veiculos.insert_one(veiculo_dict)
    veiculo_criado = await db.veiculos.find_one({"id": veiculo_dict['id']}, {"_id": 0})
    
    return {"success": True, "veiculo": veiculo_criado}


@router.put("/veiculos/{veiculo_id}")
async def atualizar_veiculo(
    veiculo_id: str, 
    veiculo: dict, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Atualizar dados do veículo"""
    veiculo['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.veiculos.update_one({"id": veiculo_id}, {"$set": veiculo})
    return {"success": True}


@router.delete("/veiculos/{veiculo_id}")
async def deletar_veiculo(
    veiculo_id: str, 
    user: User = Depends(require_role([UserRole.admin]))
):
    """Deletar veículo"""
    await db.veiculos.delete_one({"id": veiculo_id})
    return {"success": True}


@router.get("/veiculos/{veiculo_id}")
async def get_veiculo(veiculo_id: str, user: User = Depends(require_auth)):
    """Obter detalhes de um veículo"""
    veiculo = await db.veiculos.find_one({"id": veiculo_id}, {"_id": 0})
    if not veiculo:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")
    return veiculo


# ========== OFICINAS ==========
@router.get("/oficinas")
async def listar_oficinas(user: User = Depends(require_auth)):
    """Listar todas as oficinas"""
    oficinas = await db.oficinas.find({}, {"_id": 0}).to_list(1000)
    return oficinas


@router.post("/oficinas")
async def criar_oficina(
    oficina: Oficina, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Cadastrar nova oficina"""
    oficina_dict = oficina.model_dump()
    oficina_dict['created_at'] = oficina_dict['created_at'].isoformat()
    
    await db.oficinas.insert_one(oficina_dict)
    oficina_criada = await db.oficinas.find_one({"id": oficina_dict['id']}, {"_id": 0})
    
    return {"success": True, "oficina": oficina_criada}


@router.put("/oficinas/{oficina_id}")
async def atualizar_oficina(
    oficina_id: str, 
    oficina: dict, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Atualizar dados da oficina"""
    await db.oficinas.update_one({"id": oficina_id}, {"$set": oficina})
    return {"success": True}


@router.delete("/oficinas/{oficina_id}")
async def deletar_oficina(
    oficina_id: str, 
    user: User = Depends(require_role([UserRole.admin]))
):
    """Deletar oficina"""
    await db.oficinas.delete_one({"id": oficina_id})
    return {"success": True}


# ========== ABASTECIMENTOS ==========
@router.get("/abastecimentos")
async def listar_abastecimentos(
    veiculo_id: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar abastecimentos"""
    query = {}
    if veiculo_id:
        query["veiculo_id"] = veiculo_id
    
    abastecimentos = await db.abastecimentos.find(query, {"_id": 0}).sort("data", -1).to_list(1000)
    return abastecimentos


@router.post("/abastecimentos")
async def criar_abastecimento(
    abastecimento: Abastecimento, 
    user: User = Depends(require_auth)
):
    """Registrar novo abastecimento"""
    abastecimento_dict = abastecimento.model_dump()
    abastecimento_dict['motorista_id'] = user.id
    abastecimento_dict['motorista_nome'] = user.name
    abastecimento_dict['data'] = abastecimento_dict['data'].isoformat()
    abastecimento_dict['created_at'] = abastecimento_dict['created_at'].isoformat()
    
    # Calcular km/l
    ultimo_abast = await db.abastecimentos.find_one(
        {"veiculo_id": abastecimento.veiculo_id},
        {"_id": 0},
        sort=[("km_atual", -1)]
    )
    
    if ultimo_abast and ultimo_abast.get('km_atual'):
        km_rodados = abastecimento.km_atual - ultimo_abast['km_atual']
        if km_rodados > 0 and abastecimento.litros > 0:
            abastecimento_dict['km_l'] = round(km_rodados / abastecimento.litros, 2)
    
    await db.abastecimentos.insert_one(abastecimento_dict)
    
    # Atualizar km_atual do veículo
    await db.veiculos.update_one(
        {"id": abastecimento.veiculo_id},
        {"$set": {"km_atual": abastecimento.km_atual}}
    )
    
    return {"success": True, "id": abastecimento_dict['id']}


# ========== MANUTENÇÕES ==========
@router.get("/manutencoes")
async def listar_manutencoes(
    veiculo_id: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar manutenções"""
    query = {}
    if veiculo_id:
        query["veiculo_id"] = veiculo_id
    
    manutencoes = await db.manutencoes.find(query, {"_id": 0}).sort("data_agendamento", -1).to_list(1000)
    return manutencoes


@router.post("/manutencoes")
async def criar_manutencao(
    manutencao: ManutencaoVeiculo, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Agendar manutenção"""
    manutencao_dict = manutencao.model_dump()
    manutencao_dict['created_at'] = manutencao_dict['created_at'].isoformat()
    manutencao_dict['updated_at'] = manutencao_dict['updated_at'].isoformat()
    
    await db.manutencoes.insert_one(manutencao_dict)
    return {"success": True, "id": manutencao_dict['id']}


@router.put("/manutencoes/{manutencao_id}")
async def atualizar_manutencao(
    manutencao_id: str, 
    manutencao: dict, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Atualizar manutenção"""
    manutencao['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.manutencoes.update_one({"id": manutencao_id}, {"$set": manutencao})
    return {"success": True}


# ========== MULTAS ==========
@router.get("/multas")
async def listar_multas(
    veiculo_id: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Listar multas"""
    query = {}
    if veiculo_id:
        query["veiculo_id"] = veiculo_id
    
    multas = await db.multas.find(query, {"_id": 0}).sort("data_infracao", -1).to_list(1000)
    return multas


@router.post("/multas")
async def criar_multa(
    multa: Multa, 
    user: User = Depends(require_role([UserRole.admin, UserRole.supervisor]))
):
    """Registrar multa"""
    multa_dict = multa.model_dump()
    multa_dict['created_at'] = multa_dict['created_at'].isoformat()
    
    await db.multas.insert_one(multa_dict)
    return {"success": True, "id": multa_dict['id']}


# ========== VIAGENS ==========
@router.get("/viagens")
async def listar_viagens(
    veiculo_id: Optional[str] = None,
    finalizada: Optional[bool] = None,
    user: User = Depends(require_auth)
):
    """Listar viagens"""
    query = {}
    if veiculo_id:
        query["veiculo_id"] = veiculo_id
    if finalizada is not None:
        query["finalizada"] = finalizada
    
    viagens = await db.viagens.find(query, {"_id": 0}).sort("data_saida", -1).to_list(1000)
    return viagens


@router.post("/viagens")
async def criar_viagem(
    viagem: Viagem, 
    user: User = Depends(require_auth)
):
    """Iniciar viagem"""
    viagem_dict = viagem.model_dump()
    viagem_dict['motorista_id'] = user.id
    viagem_dict['motorista_nome'] = user.name
    viagem_dict['data_saida'] = viagem_dict['data_saida'].isoformat()
    viagem_dict['created_at'] = viagem_dict['created_at'].isoformat()
    
    await db.viagens.insert_one(viagem_dict)
    return {"success": True, "id": viagem_dict['id']}


@router.patch("/viagens/{viagem_id}/finalizar")
async def finalizar_viagem(
    viagem_id: str, 
    km_final: float,
    user: User = Depends(require_auth)
):
    """Finalizar viagem"""
    viagem = await db.viagens.find_one({"id": viagem_id}, {"_id": 0})
    if not viagem:
        raise HTTPException(status_code=404, detail="Viagem não encontrada")
    
    km_rodados = km_final - viagem['km_inicial']
    
    await db.viagens.update_one(
        {"id": viagem_id},
        {"$set": {
            "km_final": km_final,
            "km_rodados": km_rodados,
            "data_chegada": datetime.now(timezone.utc).isoformat(),
            "finalizada": True
        }}
    )
    
    # Atualizar km do veículo
    await db.veiculos.update_one(
        {"id": viagem['veiculo_id']},
        {"$set": {"km_atual": km_final}}
    )
    
    return {"success": True}


# ========== RELATÓRIOS ==========
@router.get("/relatorios/consumo-combustivel")
async def relatorio_consumo(
    veiculo_id: Optional[str] = None,
    user: User = Depends(require_auth)
):
    """Relatório de consumo de combustível"""
    query = {}
    if veiculo_id:
        query["veiculo_id"] = veiculo_id
    
    abastecimentos = await db.abastecimentos.find(query, {"_id": 0}).sort("data", -1).to_list(1000)
    
    # Calcular média de km/l
    consumos = [a['km_l'] for a in abastecimentos if a.get('km_l')]
    media_km_l = sum(consumos) / len(consumos) if consumos else 0
    
    return {
        "abastecimentos": abastecimentos,
        "total_litros": sum(a['litros'] for a in abastecimentos),
        "total_gasto": sum(a['valor_total'] for a in abastecimentos),
        "media_km_l": round(media_km_l, 2)
    }


@router.get("/relatorios/custo-frota")
async def relatorio_custo_frota(user: User = Depends(require_auth)):
    """Relatório de custos da frota"""
    # Abastecimentos
    abastecimentos = await db.abastecimentos.find({}, {"_id": 0}).to_list(10000)
    total_abastecimento = sum(a['valor_total'] for a in abastecimentos)
    
    # Manutenções
    manutencoes = await db.manutencoes.find({}, {"_id": 0}).to_list(10000)
    total_manutencoes = sum(m.get('valor', 0) for m in manutencoes if m.get('valor'))
    
    # Multas
    multas = await db.multas.find({}, {"_id": 0}).to_list(10000)
    total_multas = sum(m['valor'] for m in multas)
    
    return {
        "total_abastecimento": total_abastecimento,
        "total_manutencoes": total_manutencoes,
        "total_multas": total_multas,
        "total_geral": total_abastecimento + total_manutencoes + total_multas
    }
